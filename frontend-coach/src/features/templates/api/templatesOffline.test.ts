import { IDBFactory } from 'fake-indexeddb';
import { beforeEach, afterEach, describe, expect, it, vi } from 'vitest';
import { createTemplate, getTemplate, listTemplates, type CreateTemplateInput } from './templatesApi';
import { cacheTemplates, getCachedTemplates, listOfflineMutations } from '../../../shared/offline/offlineDb';

const input: CreateTemplateInput = {
  name: 'Offline routine', category: 'PULL', focus: 'Practice', intervalType: 'EMOM',
  estimatedDurationMinutes: 2, workSeconds: 40, restSeconds: 20,
  exercises: [{ name: 'Row', sets: 2, targetValue: 8, targetUnit: 'REPS', intervalLabel: 'Every minute',
    progressionProfile: 'GENERAL', exerciseFamily: 'Row', variationName: 'Row', variationRank: 1, benchmarkEligible: false }],
};

beforeEach(() => {
  localStorage.clear();
  vi.stubGlobal('indexedDB', new IDBFactory());
  vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new TypeError('Failed to fetch')));
});
afterEach(() => vi.unstubAllGlobals());

describe('normal account offline custom routines', () => {
  it('atomically saves a usable draft and creation mutation without a backend', async () => {
    const template = await createTemplate(input);
    expect(template.id).toMatch(/^local-template-/);
    expect(await getTemplate(template.id)).toEqual(template);
    expect(await listTemplates()).toEqual([template]);
    const mutations = await listOfflineMutations();
    expect(mutations).toHaveLength(1);
    expect(mutations[0]).toMatchObject({ operation: 'CREATE_TEMPLATE', localEntityId: template.id,
      body: { localExerciseIds: template.exercises.map((item) => item.id), name: input.name } });
  });

  it('survives module reload and an online snapshot that does not contain the pending routine', async () => {
    const template = await createTemplate(input);
    vi.resetModules();
    const reopened = await import('../../../shared/offline/offlineDb');
    await reopened.cacheTemplates([]);
    expect((await reopened.getCachedTemplates()).map((item) => item.id)).toContain(template.id);
    expect(await reopened.listOfflineMutations()).toHaveLength(1);
  });

  it('fails honestly when durable storage is unavailable, without reporting a volatile save', async () => {
    vi.stubGlobal('indexedDB', undefined);
    await expect(createTemplate(input)).rejects.toThrow('Offline storage is unavailable');
  });

  it('does not duplicate a local draft when the catalog is refreshed repeatedly', async () => {
    await createTemplate(input);
    await cacheTemplates([]);
    await cacheTemplates([]);
    expect(await getCachedTemplates()).toHaveLength(1);
    expect(await listOfflineMutations()).toHaveLength(1);
  });

  it('preserves a routine saved concurrently with a catalog refresh', async () => {
    const [, template] = await Promise.all([cacheTemplates([]), createTemplate(input)]);
    expect((await getCachedTemplates()).map((item) => item.id)).toContain(template.id);
    expect(await listOfflineMutations()).toHaveLength(1);
  });
});
