import { describe, expect, it } from 'vitest';
import fixtures from '../../../../backend-coach/src/test/resources/golden/strength-progression.json';
import type { SessionDto, SetPrescription } from '../../shared/api/dtos';
import { previewProgression } from './previewProgression';

describe('shared deterministic golden fixtures', () => {
  for (const fixture of fixtures) it(fixture.name, () => {
    const p: SetPrescription = { exerciseIdentity: 'bench', equipment: 'barbell', grip: '', loadType: 'EXTERNAL', setRole: 'WORKING', targetKind: 'REP_RANGE', repMin: 6, repMax: 8, loadKg: 20, loadIncrementKg: 2.5, restSeconds: 0, strategy: 'DOUBLE_PROGRESSION' };
    const session = { id: 'local-golden', plannedSets: fixture.reps.map((_, i) => ({ id: `s${i}`, exerciseId: 'bench', exerciseName: 'Bench', setNumber: i + 1, prescription: p })),
      setLogs: fixture.reps.flatMap((reps, i) => reps === null ? [] : [{ blockId: 'bench', setNumber: i + 1, completedReps: reps, loadKg: 20, rir: fixture.rir, status: 'COMPLETED' }]),
      finishSignals: { energy: fixture.energy } } as SessionDto;
    const [target] = previewProgression(session);
    expect(target.decision).toBe(fixture.decision); expect(target.prescription?.loadKg).toBe(fixture.load);
    expect(target.setPlans?.map(s => s.prescription.repMin)).toEqual(fixture.minimums);
  });
});
