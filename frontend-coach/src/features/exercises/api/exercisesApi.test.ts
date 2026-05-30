import { beforeEach, describe, expect, it, vi } from 'vitest';
import { getExercise, listExercises, listSkillTracks } from './exercisesApi';

vi.mock('@capacitor/core', () => ({
  Capacitor: {
    isNativePlatform: () => false,
  },
}));

describe('exercise catalog api', () => {
  beforeEach(() => {
    localStorage.clear();
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue({
      ok: true,
      status: 200,
      json: () => Promise.resolve([]),
    }));
  });

  it('requests filtered exercises from the backend-owned catalog endpoint', async () => {
    await listExercises({ modality: 'SKILL', difficulty: 'INTERMEDIATE', equipment: 'rings' });

    const [url] = vi.mocked(fetch).mock.calls[0] ?? [];

    expect(String(url)).toContain('/api/v1/exercises?');
    expect(String(url)).toContain('modality=SKILL');
    expect(String(url)).toContain('difficulty=INTERMEDIATE');
    expect(String(url)).toContain('equipment=rings');
  });

  it('requests skill tracks without calculating them on the frontend', async () => {
    await listSkillTracks();

    const [url] = vi.mocked(fetch).mock.calls[0] ?? [];

    expect(url).toBe('/api/v1/skills/tracks');
  });

  it('requests one exercise for the detail route', async () => {
    await getExercise('ring-row');

    const [url] = vi.mocked(fetch).mock.calls[0] ?? [];

    expect(url).toBe('/api/v1/exercises/ring-row');
  });
});
