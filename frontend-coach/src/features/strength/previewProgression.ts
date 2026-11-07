import type { NextTargetItemDto, SessionDto, SetPlan } from '../../shared/api/dtos';

export function previewProgression(session: SessionDto): NextTargetItemDto[] {
  const groups = new Map<string, typeof session.plannedSets>();
  for (const set of session.plannedSets) if (set.prescription?.setRole === 'WORKING') groups.set(set.exerciseId, [...groups.get(set.exerciseId) ?? [], set]);
  return [...groups.values()].map((sets, index) => {
    const original = sets[0].prescription!;
    const logs = sets.map(s => session.setLogs.find(l => l.blockId === s.exerciseId && l.setNumber === s.setNumber));
    const sameLoad = (i: number) => original.loadType === 'BODYWEIGHT' || logs[i]?.loadKg !== undefined && Math.abs(logs[i]!.loadKg! - sets[i].prescription!.loadKg) < .001;
    const observed = logs.every((l, i) => l && l.status !== 'SKIPPED' && !l.usedBodyweightFallback && sameLoad(i));
    const complete = observed && logs.every((l, i) => l!.status === 'COMPLETED' && l!.completedReps >= sets[i].prescription!.repMax);
    const mixed = new Set(sets.map(s => s.prescription!.loadKg)).size > 1 || new Set(sets.map(s => s.prescription!.strategy)).size > 1;
    const stressed = session.finishSignals?.jointStress === 'HIGH' || (session.finishSignals?.rpe ?? 0) >= 9 || session.finishSignals?.energy === 'LOW' || logs.some(l => l?.rir === 0);
    const missed = logs.filter((l, i) => l && (l.status === 'FAILED' || l.completedReps < sets[i].prescription!.repMin)).length;
    let next = original; let decision: NextTargetItemDto['decision'] = 'REPEAT';
    if (!mixed && observed && missed * 2 >= sets.length && original.loadType === 'EXTERNAL' && original.targetKind !== 'DURATION' && original.loadKg >= original.loadIncrementKg && original.strategy !== 'MAINTENANCE') {
      next = { ...original, loadKg: Math.round((original.loadKg - original.loadIncrementKg) * 1000) / 1000 }; decision = 'REDUCE_LOAD';
    }
    if (complete && !mixed && !stressed && original.strategy !== 'MAINTENANCE') {
      if (['DOUBLE_PROGRESSION', 'FIXED_REPS_LOAD'].includes(original.strategy) && original.loadType === 'EXTERNAL' && original.loadKg + original.loadIncrementKg <= 2000) next = { ...original, loadKg: Math.round((original.loadKg + original.loadIncrementKg) * 1000) / 1000 };
      else if ((original.strategy === 'HOLD_TIME' || original.targetKind === 'DURATION') && original.repMax <= 9995) next = { ...original, repMin: original.repMin + 5, repMax: original.repMax + 5 };
      else if (original.strategy === 'REP_PROGRESSION' && original.loadType !== 'ASSISTANCE' && original.repMax < 10000) next = { ...original, repMin: original.repMin + 1, repMax: original.repMax + 1 };
      if (next !== original) decision = 'PROGRESS';
    }
    const plans: SetPlan[] = sets.map((s, i) => {
      let p = s.prescription!;
      if (!mixed && decision !== 'REPEAT') p = { ...p, repMin: next.repMin, repMax: next.repMax, loadKg: next.loadKg };
      else if (!mixed && !stressed && observed && !missed && original.strategy === 'DOUBLE_PROGRESSION' && logs[i]?.status === 'COMPLETED') p = { ...p, repMin: Math.min(p.repMax, logs[i]!.completedReps + 1) };
      return { setKey: s.setKey ?? `${s.exerciseId}:${s.setNumber}`, prescription: p, targetRir: s.targetRir };
    });
    return { id: `${session.id}:${sets[0].exerciseId}:preview`, exerciseId: sets[0].exerciseId, exerciseName: sets[0].exerciseName,
      classification: stressed || decision === 'REDUCE_LOAD' ? 'HARD' : 'NORMAL', decision, prescription: next, setPlans: plans, targetSets: sets.length,
      targetText: plans.map(p => `${p.prescription.loadKg} kg × ${p.prescription.repMin}${p.prescription.repMax === p.prescription.repMin ? '' : `–${p.prescription.repMax}`}${p.prescription.targetKind === 'DURATION' ? ' s' : ''}`).join(' / '),
      progressionLever: 'Pending official sync', reason: 'Device preview from saved working sets.', explanation: 'The official backend target replaces this preview after sync.', whyThisTarget: 'Warm-ups and backoffs do not drive working-set progression.', confidence: .5, displayOrder: index + 1, ruleVersion: 'strength-v2' };
  });
}
