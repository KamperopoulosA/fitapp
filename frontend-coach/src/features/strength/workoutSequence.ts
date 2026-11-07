import type { PlannedSetDto } from '../../shared/api/dtos';
export type OrderedSet = PlannedSetDto & { roundEnd: boolean };

export function workoutSequence(sets: PlannedSetDto[]): OrderedSet[] {
  const groups = new Map<string, PlannedSetDto[]>();
  for (const set of sets) { const key = set.groupId ?? set.exerciseId; groups.set(key, [...groups.get(key) ?? [], set]); }
  return [...groups.values()].flatMap(group => {
    if (!group[0].groupId) return group.map(s => ({ ...s, roundEnd: true }));
    const warmups = group.filter(s => s.prescription?.setRole === 'WARMUP').map(s => ({ ...s, roundEnd: true }));
    const entries = [...new Set(group.map(s => s.exerciseId))].map(id => group.filter(s => s.exerciseId === id && s.prescription?.setRole === 'WORKING'));
    const working: OrderedSet[] = [];
    for (let i = 0; i < Math.max(0, ...entries.map(e => e.length)); i++) {
      const round = entries.flatMap(e => e[i] ? [e[i]] : []);
      working.push(...round.map((s, n) => ({ ...s, roundEnd: n === round.length - 1 })));
    }
    return [...warmups, ...working, ...group.filter(s => s.prescription?.setRole === 'BACKOFF').map(s => ({ ...s, roundEnd: true }))];
  });
}
export function restAfter(set: OrderedSet, final: boolean) {
  if (final) return 0;
  if (set.groupId && set.prescription?.setRole === 'WORKING') return set.roundEnd ? set.groupRestSeconds ?? 90 : 0;
  return set.prescription?.restSeconds ?? 90;
}
