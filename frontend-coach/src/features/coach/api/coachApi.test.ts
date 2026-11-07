import { beforeEach, describe, expect, it, vi } from 'vitest';
import { getTodayCoachInsight } from './coachApi';
import { getTrainingProfile, updateTrainingProfile } from './profileApi';
import { IDBFactory } from 'fake-indexeddb';
import { listOfflineMutations } from '../../../shared/offline/offlineDb';
import { setAuthSession } from '../../../shared/auth/authStorage';

vi.mock('../../../shared/offline/syncOfflineQueue', () => ({ syncOfflineQueue: vi.fn() }));

vi.mock('@capacitor/core', () => ({
  Capacitor: {
    isNativePlatform: () => false,
  },
}));

describe('coach api', () => {
  beforeEach(() => {
    localStorage.clear();
    vi.stubGlobal('indexedDB', new IDBFactory());
    setAuthSession('profile-test-token', { id: 'profile-user', displayName: 'Trainer', email: 'profile@test.com', role: 'USER' });
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue({
      ok: true,
      status: 200,
      json: () => Promise.resolve({ ok: true }),
    }));
  });

  it('loads the backend coach insight for today', async () => {
    await getTodayCoachInsight();

    const [url] = vi.mocked(fetch).mock.calls[0] ?? [];

    expect(url).toBe('/api/v1/coach/today');
  });

  it('saves training profile inputs for AI personalization', async () => {
    await updateTrainingProfile({
      goal: 'Build pull-up density',
      experienceLevel: 'INTERMEDIATE',
      trainingDaysPerWeek: 3,
      preferredSessionMinutes: 35,
      equipment: ['rings', 'pull-up bar'],
      constraintNotes: 'Keep elbows calm',
      progressionAggressiveness: 'BALANCED',
    });

    const queued = await listOfflineMutations();
    expect(queued).toHaveLength(1);
    expect(queued[0]).toMatchObject({ operation: 'UPDATE_TRAINING_PROFILE', ownerUserId: 'profile-user', schemaVersion: 2 });
    expect(queued[0].body).toMatchObject({
      goal: 'Build pull-up density',
      constraintNotes: 'Keep elbows calm',
    });
    expect(fetch).not.toHaveBeenCalled();
    expect(await getTrainingProfile()).toMatchObject({ goal: 'Build pull-up density', constraintNotes: 'Keep elbows calm' });
    expect(fetch).not.toHaveBeenCalled();
  });
});
