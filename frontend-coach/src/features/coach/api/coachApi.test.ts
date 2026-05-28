import { beforeEach, describe, expect, it, vi } from 'vitest';
import { getTodayCoachInsight } from './coachApi';
import { updateTrainingProfile } from './profileApi';

vi.mock('@capacitor/core', () => ({
  Capacitor: {
    isNativePlatform: () => false,
  },
}));

describe('coach api', () => {
  beforeEach(() => {
    localStorage.clear();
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

    const [url, init] = vi.mocked(fetch).mock.calls[0] ?? [];

    expect(url).toBe('/api/v1/profile/training');
    expect(init?.method).toBe('PUT');
    expect(JSON.parse(String(init?.body))).toMatchObject({
      goal: 'Build pull-up density',
      constraintNotes: 'Keep elbows calm',
    });
  });
});
