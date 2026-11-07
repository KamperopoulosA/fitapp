import { useEffect, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { Check, Pencil, Plus, Undo2, SkipForward, X } from 'lucide-react';
import type { PlannedSetDto, SessionDto, SetLogDto } from '../../shared/api/dtos';
import { loadStrengthSession, previousSets, comparisonKey } from './api';
import { accountStorage } from '../../shared/offline/accountScope';
import { completeOfflineSession, saveOfflineSession } from '../../shared/offline/offlineSessions';
import { createClientRequestId, queueOfflineEvent } from '../../shared/offline/workoutQueue';
import { syncOfflineQueue } from '../../shared/offline/syncOfflineQueue';
import { listExercises } from '../exercises/api/exercisesApi';

export function StrengthSessionPage() {
  const [params] = useSearchParams(); const id = params.get('sessionId') ?? '';
  const query = useQuery({ queryKey: ['strength-session', id], queryFn: () => loadStrengthSession(id), enabled: !!id });
  if (!id) return <p>No workout selected.</p>;
  if (query.isPending) return <p>Restoring workout...</p>;
  if (!query.data) return <p role="alert">{query.error?.message ?? 'Workout unavailable.'}</p>;
  return <StrengthLogger key={id} initial={query.data} />;
}

function StrengthLogger({ initial }: { initial: SessionDto }) {
  const [session, setSession] = useState(initial);
  const [error, setError] = useState(''); const [finishing, setFinishing] = useState(false);
  const [rpe, setRpe] = useState(7);
  const [restUntil, setRestUntil] = useState(Number(accountStorage.getItem(`strength.rest.${initial.id}`) ?? '0'));
  const [now, setNow] = useState(Date.now());
  const navigate = useNavigate();
  const previous = useQuery({ queryKey: ['strength-previous'], queryFn: previousSets });
  const catalog = useQuery({ queryKey: ['strength', 'catalog'], queryFn: () => listExercises({}) });
  useEffect(() => { const timer = window.setInterval(() => setNow(Date.now()), 500); return () => clearInterval(timer); }, []);
  const rest = Math.max(0, Math.ceil((restUntil - now) / 1000));
  const unit = accountStorage.getItem('loadUnit') === 'lb' ? 'lb' : 'kg';
  const factor = unit === 'lb' ? 2.2046226218 : 1;
  const persist = (next: SessionDto) => { saveOfflineSession(next); setSession(next); };
  const queue = (path: string, body: Record<string, unknown>) => {
    const requestId = createClientRequestId('strength');
    queueOfflineEvent({ id: requestId, method: 'POST', path: `/api/v1/sessions/${session.id}/${path}`,
      localSessionId: session.id.startsWith('local-') ? session.id : undefined, body: { ...body, clientRequestId: requestId } });
    return requestId;
  };
  const save = (set: PlannedSetDto, reps: number, weight: number, rir: number | undefined, skipped = false) => {
    setError('');
    try {
      if (!Number.isInteger(reps) || reps < 0 || !Number.isFinite(weight) || weight < 0 || (rir !== undefined && (!Number.isInteger(rir) || rir < 0 || rir > 10))) throw new Error('Check reps, weight and RIR.');
      const loadKg = Math.round(weight / factor * 1000) / 1000;
      const status = skipped ? 'SKIPPED' : 'COMPLETED';
      const logId = queue('sets', { blockId: set.exerciseId, setNumber: set.setNumber, completedReps: skipped ? 0 : reps, loadKg, rir, status });
      const log: SetLogDto = { id: logId, plannedSetId: set.id, blockId: set.exerciseId, exerciseName: set.exerciseName,
        setNumber: set.setNumber, plannedValue: set.targetValue, plannedUnit: set.targetUnit, completedReps: skipped ? 0 : reps,
        loadKg, rir, status, usedBodyweightFallback: false, loggedAt: new Date().toISOString() };
      const logs = [...session.setLogs.filter(l => !(l.blockId === set.exerciseId && l.setNumber === set.setNumber)), log];
      persist({ ...session, setLogs: logs });
      const deadline = !skipped && logs.length < session.plannedSets.length ? Date.now() + (set.prescription?.restSeconds ?? 90) * 1000 : 0;
      accountStorage.setItem(`strength.rest.${session.id}`, String(deadline)); setRestUntil(deadline);
    } catch (e) { setError(e instanceof Error ? e.message : 'Set could not be saved.'); }
  };
  const groups = [...new Set(session.plannedSets.map(s => s.exerciseId))];
  const finished = session.setLogs.length === session.plannedSets.length;
  return <div className="space-y-5">
    <div className="toolbar-band"><div><p className="section-kicker">Strength workout</p><h2 className="text-2xl font-bold break-words">{session.templateName}</h2></div>
      <span className="text-sm tabular-nums">{session.setLogs.length}/{session.plannedSets.length} sets</span></div>
    {groups.map(group => {
      const sets = session.plannedSets.filter(s => s.exerciseId === group);
      return <section key={group} className="space-y-3 border-b border-[var(--border)] pb-5">
        <h3 className="font-bold text-lg">{sets[0].exerciseName}</h3>
        {sets.some(set => !session.setLogs.some(log => log.blockId === group && log.setNumber === set.setNumber)) && <label className="block text-sm">Replace remaining sets<select className="form-input" value="" onChange={e => {
          const exercise = catalog.data?.find(item => item.id === e.target.value); const original = sets[0].prescription;
          if (!exercise || !original) return;
          const replacementBlockId = `replacement-${crypto.randomUUID()}`;
          const prescription = { ...original, exerciseIdentity: exercise.id, equipment: exercise.equipment, grip: '', setRole: 'WORKING' as const,
            loadType: exercise.loadCapable ? 'EXTERNAL' as const : 'BODYWEIGHT' as const, loadKg: exercise.loadCapable ? original.loadKg : 0 };
          let number = 0;
          try { queue('substitute', { blockId: group, replacementBlockId, name: exercise.name, prescription });
            persist({ ...session, plannedSets: session.plannedSets.map(set => set.exerciseId === group && !session.setLogs.some(log => log.blockId === group && log.setNumber === set.setNumber)
              ? { ...set, exerciseId: replacementBlockId, exerciseName: exercise.name, setNumber: ++number, prescription,
                targetValue: prescription.repMin, defaultLoadKg: prescription.loadKg, targetUnit: prescription.targetKind === 'DURATION' ? 'SECONDS' : 'REPS' } : set) });
          } catch (error) { setError(String(error)); }
        }}><option value="">Keep current exercise</option>{catalog.data?.map(e => <option key={e.id} value={e.id}>{e.name}</option>)}</select></label>}
        <div className="strength-table text-xs text-[var(--muted)]"><span>Set</span><span>Previous</span><span>{unit}</span><span>{sets[0].targetUnit === 'SECONDS' ? 'Sec' : 'Reps'}</span><span>Done</span></div>
        {sets.map(set => <SetRow key={set.id} set={set} factor={factor} log={session.setLogs.find(l => l.blockId === group && l.setNumber === set.setNumber)}
          previous={(previous.data ?? []).find(p => set.prescription && p.comparisonKey === comparisonKey(set.prescription) && p.setNumber === set.setNumber)}
          onSave={(reps, load, rir, skip) => save(set, reps, load, rir, skip)} onUndo={() => {
            try { queue('undo-set', { blockId: group, setNumber: set.setNumber }); persist({ ...session, setLogs: session.setLogs.filter(l => !(l.blockId === group && l.setNumber === set.setNumber)) }); }
            catch (e) { setError(String(e)); }
          }} />)}
        <button className="secondary-button gap-2" type="button" onClick={() => {
          const source = sets[sets.length - 1]; if (!source.prescription) return;
          const setNumber = Math.max(...sets.map(s => s.setNumber)) + 1;
          try { const prescription = { ...source.prescription, setRole: 'WORKING' as const };
            queue('planned-sets', { blockId: group, setNumber, prescription });
            persist({ ...session, plannedSets: [...session.plannedSets, { ...source, id: crypto.randomUUID(), setNumber, prescription }] });
          } catch (e) { setError(String(e)); }
        }}><Plus size={18} />Set</button>
      </section>;
    })}
    {error && <p role="alert" className="text-red-600">{error}</p>}
    <label className="block">Session effort (RPE)<input className="form-input max-w-28" type="number" min={1} max={10} value={rpe} onChange={e => setRpe(e.target.valueAsNumber)} /></label>
    {finished && <p className="text-teal-700 font-semibold">Ready to finish</p>}
    <button type="button" className="primary-button w-full" disabled={!finished || finishing} onClick={() => {
      if (!Number.isInteger(rpe) || rpe < 1 || rpe > 10) { setError('Enter RPE from 1 to 10.'); return; }
      setFinishing(true);
      try { queue('complete', { rpe, jointStress: 'NONE', energy: 'NORMAL' }); completeOfflineSession(session.id);
        navigate(`/sessions/summary?sessionId=${session.id}`); void syncOfflineQueue();
      } catch (e) { setError(String(e)); setFinishing(false); }
    }}>{finishing ? 'Saving...' : 'Finish workout'}</button>
    {!finished && rest > 0 && <div role="timer" aria-label="Rest timer" className="sticky bottom-24 z-20 flex justify-between items-center rounded-lg bg-[#111318] p-4 text-white shadow-lg">
      <span className="font-semibold tabular-nums">Rest {Math.floor(rest / 60)}:{String(rest % 60).padStart(2, '0')}</span>
      <button type="button" aria-label="Skip rest" title="Skip rest" onClick={() => { setRestUntil(0); accountStorage.removeItem(`strength.rest.${session.id}`); }}><SkipForward /></button></div>}
  </div>;
}

function SetRow({ set, log, previous, factor, onSave, onUndo }: { set: PlannedSetDto; log?: SetLogDto;
  previous?: { loadKg?: number; reps: number }; factor: number;
  onSave: (reps: number, weight: number, rir?: number, skip?: boolean) => void; onUndo: () => void }) {
  const [editing, setEditing] = useState(false);
  const [reps, setReps] = useState(log?.completedReps ?? set.prescription?.repMin ?? set.targetValue);
  const [weight, setWeight] = useState(Math.round((log?.loadKg ?? set.prescription?.loadKg ?? set.defaultLoadKg ?? 0) * factor * 1000) / 1000);
  const [rir, setRir] = useState<string>(log?.rir?.toString() ?? '');
  return <div className={`rounded-md py-1 ${log ? 'bg-[var(--positive-bg)]' : ''}`}>
    <div className="strength-table">
      <span className="text-sm">{set.prescription?.setRole === 'WARMUP' ? 'W' : set.setNumber}</span>
      <span className="text-xs text-[var(--muted)]">{previous ? `${Math.round((previous.loadKg ?? 0) * factor * 10) / 10} x ${previous.reps}` : '-'}</span>
      <input aria-label={`${set.exerciseName} set ${set.setNumber} weight`} className="strength-input" type="number" min={0} step="any" inputMode="decimal" value={weight} disabled={!!log && !editing} onChange={e => setWeight(e.target.valueAsNumber)} />
      <input aria-label={`${set.exerciseName} set ${set.setNumber} reps`} className="strength-input" type="number" min={0} inputMode="numeric" value={reps} disabled={!!log && !editing} onChange={e => setReps(e.target.valueAsNumber)} />
      <button type="button" aria-label={`${log && !editing ? 'Edit' : 'Complete'} set ${set.setNumber}`} title={log && !editing ? 'Edit set' : 'Complete set'} className="flex h-11 items-center justify-center rounded-md bg-teal-700 text-white" onClick={() => {
        if (log && !editing) setEditing(true); else { onSave(reps, weight, rir === '' ? undefined : Number(rir)); setEditing(false); }
      }}>{log && !editing ? <Pencil size={18} /> : <Check size={20} />}</button>
    </div>
    <details className="mt-1 text-xs"><summary className="cursor-pointer py-2 text-[var(--muted)]">Effort and options</summary><div className="flex items-end gap-3 pb-2">
      <label>RIR<input className="form-input max-w-20" type="number" min={0} max={10} placeholder="-" value={rir} onChange={e => setRir(e.target.value)} /></label>
      {log && <button type="button" className="p-3" aria-label={`Undo set ${set.setNumber}`} title="Undo set" onClick={onUndo}><Undo2 size={19} /></button>}
      {!log && <button type="button" className="p-3" aria-label={`Skip set ${set.setNumber}`} title="Skip set" onClick={() => onSave(0, weight, undefined, true)}><X size={19} /></button>}
    </div></details>
  </div>;
}
