import { useEffect, useRef, useState } from 'react';
import { Link, Navigate, useNavigate, useSearchParams } from 'react-router-dom';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { ArrowLeft, Check, ChevronLeft, ChevronRight, List, Minus, MoreHorizontal, Plus, SkipForward, Timer, Undo2 } from 'lucide-react';
import type { PlannedSetDto, SessionDto, SetLogDto, SetLogStatusDto, SyncMutationOperationDto } from '../../shared/api/dtos';
import { accountStorage } from '../../shared/offline/accountScope';
import { commitOfflineChanges } from '../../shared/offline/offlineDb';
import { Sheet } from '../../shared/components/Sheet';
import { comparisonKey, loadStrengthSession, previousSets, saveStrengthAction } from './api';
import { restAfter, workoutSequence } from './workoutSequence';
import { syncOfflineQueue } from '../../shared/offline/syncOfflineQueue';
import { listExercises } from '../exercises/api/exercisesApi';
import { QuitWorkout } from '../active-session/components/QuitWorkout';

export function StrengthFocusPage() {
  const [params] = useSearchParams(); const id = params.get('sessionId') ?? '';
  const query = useQuery({ queryKey: ['strength-session', id], queryFn: () => loadStrengthSession(id), enabled: !!id });
  if (query.isPending) return <p role="status">Restoring workout...</p>;
  if (!query.data) return <p role="alert">{query.error?.message ?? 'Workout not found.'}</p>;
  if (query.data.status === 'COMPLETED') return <Navigate replace to={`/sessions/summary?sessionId=${query.data.id}`} />;
  if (query.data.status === 'CANCELLED') return <div className="space-y-3"><p>Workout cancelled.</p><Link to="/today" className="secondary-button">Back to Today</Link></div>;
  return <FocusLogger key={id} initial={query.data} />;
}

function FocusLogger({ initial }: { initial: SessionDto }) {
  const queryClient = useQueryClient();
  const [session, setSession] = useState(initial); const [busy, setBusy] = useState(false); const lock = useRef(false);
  const [error, setError] = useState(''); const [sheet, setSheet] = useState<'overview' | 'options' | 'finish' | null>(null);
  const navigate = useNavigate(); const previous = useQuery({ queryKey: ['strength-previous'], queryFn: previousSets });
  const catalog = useQuery({ queryKey: ['strength', 'catalog'], queryFn: () => listExercises({}) });
  const sequence = workoutSequence(session.plannedSets);
  const logged = (set: PlannedSetDto) => session.setLogs.find(l => l.blockId === set.exerciseId && l.setNumber === set.setNumber);
  const [key, setKey] = useState(initial.deviceState?.focusSetKey ?? sequence.find(s => !logged(s))?.id ?? sequence[0]?.id);
  const active = sequence.find(s => s.id === key) ?? sequence.find(s => !logged(s)) ?? sequence[0];
  const log = active ? logged(active) : undefined;
  const [weight, setWeight] = useState(''); const [reps, setReps] = useState(''); const [rir, setRir] = useState(''); const [showRir, setShowRir] = useState(false);
  const [rpe, setRpe] = useState(''); const [stress, setStress] = useState(''); const [energy, setEnergy] = useState(''); const [notes, setNotes] = useState('');
  const unit = accountStorage.getItem('loadUnit') === 'lb' ? 'lb' : 'kg'; const factor = unit === 'lb' ? 2.2046226218 : 1;
  useEffect(() => {
    setReps(String(log?.completedReps ?? active?.prescription?.repMin ?? active?.targetValue ?? 0));
    setWeight(String(Math.round((log?.loadKg ?? active?.prescription?.loadKg ?? active?.defaultLoadKg ?? 0) * factor * 1000) / 1000));
    setRir(log?.rir?.toString() ?? ''); setShowRir(false);
  }, [active?.id, log?.id, factor]);
  const remaining = sequence.filter(s => !logged(s));
  const perform = async (next: SessionDto, operation: SyncMutationOperationDto, body: Record<string, unknown>, extras?: { operation: SyncMutationOperationDto; body: Record<string, unknown> }[]) => {
    if (lock.current) return false;
    lock.current = true; setBusy(true); setError('');
    try {
      await saveStrengthAction(next, operation, body, extras);
      queryClient.setQueryData(['strength-session', next.id], next);
      setSession(next);
      return true;
    }
    catch (e) { setError(e instanceof Error ? e.message : 'Nothing was saved. Retry.'); return false; }
    finally { lock.current = false; setBusy(false); }
  };
  const save = async (status: SetLogStatusDto = 'COMPLETED') => {
    const value = status === 'SKIPPED' ? 0 : Number(reps), load = Math.round(Number(weight) / factor * 1000) / 1000;
    if (reps === '' || !Number.isInteger(value) || value < 0 || value > 10000 || weight === '' || !Number.isFinite(load) || load < 0 || load > 2000
      || rir !== '' && (!Number.isInteger(Number(rir)) || Number(rir) < 0 || Number(rir) > 10)) { setError('Check reps, weight and optional RIR.'); return; }
    const body = { blockId: active.exerciseId, setNumber: active.setNumber, completedReps: value, loadKg: load, rir: rir === '' ? undefined : Number(rir), status };
    const entry: SetLogDto = { ...body, id: crypto.randomUUID(), plannedSetId: active.id, exerciseName: active.exerciseName,
      plannedValue: active.targetValue, plannedUnit: active.targetUnit, usedBodyweightFallback: false, loggedAt: new Date().toISOString() };
    const logs = [...session.setLogs.filter(l => !(l.blockId === active.exerciseId && l.setNumber === active.setNumber)), entry];
    const nextSet = sequence.find(s => !(s.exerciseId === active.exerciseId && s.setNumber === active.setNumber) && !logged(s));
    const focus = log ? active.id : nextSet?.id ?? active.id;
    const rest = !log && status === 'COMPLETED' ? restAfter(active, !nextSet) : 0;
    const deviceState = log ? session.deviceState : { focusSetKey: focus, restUntil: rest ? Date.now() + rest * 1000 : 0, restSetKey: active.id };
    if (await perform({ ...session, setLogs: logs, deviceState }, 'LOG_SET', body)) { setKey(focus); setSheet(null); }
  };
  const adjustRest = async (delta: number | null) => {
    const next = { ...session, deviceState: { ...session.deviceState, restUntil: delta === null ? 0 : Math.max(Date.now(), session.deviceState?.restUntil ?? 0) + delta * 1000 } };
    try { await commitOfflineChanges([{ store: 'sessions', id: session.id, value: next }]); setSession(next); } catch (e) { setError(String(e)); }
  };
  if (!active) return <p>No planned sets. Return to Train.</p>;
  const ordinal = session.plannedSets.filter(s => s.exerciseId === active.exerciseId && s.prescription?.setRole === 'WORKING').findIndex(s => s.id === active.id) + 1;
  const prev = (previous.data ?? []).find(p => active.prescription && p.comparisonKey === comparisonKey(active.prescription) && p.setNumber === ordinal);
  return <div className="focus-workout">
    <div className="workout-heading"><button className="icon-button" title="Return to Train" aria-label="Return to Train" onClick={() => navigate('/train')}><ArrowLeft /></button>
      <div className="min-w-0"><p className="text-sm text-[var(--muted)]">{session.templateName}</p><p className="font-semibold">{session.setLogs.length} / {sequence.length} sets</p></div>
      <button className="icon-button" title="Workout overview" aria-label="Workout overview" onClick={() => setSheet('overview')}><List /></button>
      <QuitWorkout session={session} disabled={busy} /></div>
    <div className="focus-body">
      <div className="flex items-start justify-between gap-2"><div><p className="section-kicker">{active.groupId ? 'Superset' : 'Strength'} · {active.prescription?.setRole.toLowerCase() ?? 'working'} set {active.setNumber}</p>
        <h1 className="mt-2 text-2xl font-bold">{active.exerciseName}</h1></div><button className="icon-button" title="Set options" aria-label="Set options" onClick={() => setSheet('options')}><MoreHorizontal /></button></div>
      <p className="previous-line">Previous <strong>{prev ? `${Math.round((prev.loadKg ?? 0) * factor * 10) / 10} ${unit} × ${prev.reps}` : 'No comparable set yet'}</strong></p>
      <p className="text-sm text-[var(--muted)]">Target {active.prescription?.repMin ?? active.targetValue}{active.prescription && active.prescription.repMax !== active.prescription.repMin ? `–${active.prescription.repMax}` : ''} {active.targetUnit === 'SECONDS' ? 'seconds' : 'reps'}{active.targetRir !== undefined && active.targetRir !== null ? ` · ${active.targetRir} RIR` : ''}</p>
      <div className="focus-controls">
        <NumberControl label={active.prescription?.loadType === 'ASSISTANCE' ? `Assistance ${unit}` : `Weight ${unit}`} value={weight} onChange={setWeight} step={(active.prescription?.loadIncrementKg ?? 2.5) * factor} disabled={busy} />
        <NumberControl label={active.targetUnit === 'SECONDS' ? 'Seconds' : 'Reps'} value={reps} onChange={setReps} step={1} disabled={busy} />
      </div>
      <button className="text-button" type="button" onClick={() => setShowRir(!showRir)}>{showRir ? 'Hide effort' : 'Add effort (RIR)'}</button>
      {showRir && <label className="block text-sm">Reps in reserve<input className="form-input max-w-32" type="number" inputMode="numeric" min={0} max={10} value={rir} onChange={e => setRir(e.target.value)} /></label>}
      {error && <p role="alert" className="error-notice">{error}</p>}
      <p role="status" className="saved-indicator"><Check size={16} />{busy ? 'Saving...' : error ? 'Changes not saved. Retry.' : 'Workout saved on device'}</p>
      <div className="flex justify-between"><button className="icon-button" aria-label="Previous set" title="Previous set" disabled={sequence.indexOf(active) === 0} onClick={() => setKey(sequence[sequence.indexOf(active) - 1].id)}><ChevronLeft /></button>
        <button className="text-button" onClick={() => setSheet('finish')}>{remaining.length ? 'Finish early' : 'Ready to finish'}</button>
        <button className="icon-button" aria-label="Next set" title="Next set" disabled={sequence.indexOf(active) === sequence.length - 1} onClick={() => setKey(sequence[sequence.indexOf(active) + 1].id)}><ChevronRight /></button></div>
    </div>
    <div className="workout-dock">
      {!!remaining.length && <RestClock until={session.deviceState?.restUntil ?? 0} onAdjust={adjustRest} />}
      <button className="primary-button w-full gap-2" disabled={busy} onClick={() => remaining.length || log && remaining.length ? void save() : setSheet('finish')}>
        {remaining.length ? <><Check size={22} />{log ? 'Save changes' : 'Complete set'}</> : 'Finish workout'}</button>
    </div>
    {sheet === 'overview' && <Sheet title="Workout overview" onClose={() => setSheet(null)}><ol className="space-y-1">{sequence.map(s => <li key={s.id}><button className="overview-row" onClick={() => { setKey(s.id); setSheet(null); }}><span>{s.exerciseName}<small>Set {s.setNumber} · {s.prescription?.setRole.toLowerCase()}</small></span><span>{logged(s) ? <Check /> : '—'}</span></button></li>)}</ol></Sheet>}
    {sheet === 'options' && <Sheet title="Set options" onClose={() => setSheet(null)}>
      <div className="grid gap-2">{log && <button className="primary-button" disabled={busy} onClick={() => void save(log.status)}>Save changes</button>}<button className="secondary-button gap-2" disabled={busy} onClick={() => void save('SKIPPED')}><SkipForward size={20} />Skip set</button>
        <button className="secondary-button" disabled={busy} onClick={() => void save('FAILED')}>Mark failed</button>
        {log && <button className="secondary-button gap-2" disabled={busy} onClick={async () => {
          const next = { ...session, setLogs: session.setLogs.filter(l => l !== log), deviceState: session.deviceState?.restSetKey === active.id ? { ...session.deviceState, restUntil: 0 } : session.deviceState };
          if (await perform(next, 'UNDO_SET', { blockId: active.exerciseId, setNumber: active.setNumber })) setSheet(null);
        }}><Undo2 size={20} />Undo set</button>}
        <button className="secondary-button gap-2" disabled={busy} onClick={async () => {
          const sets = session.plannedSets.filter(s => s.exerciseId === active.exerciseId); const source = sets[sets.length - 1]; if (!source.prescription) return;
          const number = Math.max(...sets.map(s => s.setNumber)) + 1; const plannedKey = crypto.randomUUID(); const prescription = { ...source.prescription, setRole: 'WORKING' as const };
          const set = { ...source, id: crypto.randomUUID(), setKey: plannedKey, setNumber: number, prescription };
          if (await perform({ ...session, plannedSets: [...session.plannedSets, set] }, 'APPEND_SET', { blockId: active.exerciseId, setNumber: number, setKey: plannedKey, prescription })) { setKey(set.id); setSheet(null); }
        }}><Plus size={20} />Add set</button></div>
      <label className="block mt-5">Replace unlogged sets<select className="form-input" value="" disabled={busy} onChange={async e => {
        const item = catalog.data?.find(x => x.id === e.target.value); if (!item || !active.prescription) return;
        const blockId = `replacement-${crypto.randomUUID()}`; let number = 0;
        const prescription = { ...active.prescription, exerciseIdentity: item.id, equipment: item.equipment, grip: '', setRole: 'WORKING' as const,
          loadType: item.loadCapable ? 'EXTERNAL' as const : 'BODYWEIGHT' as const, loadKg: item.loadCapable ? active.prescription.loadKg : 0 };
        const sets = session.plannedSets.map(s => s.exerciseId === active.exerciseId && !logged(s) ? { ...s, exerciseId: blockId, exerciseName: item.name, prescription, setNumber: ++number } : s);
        if (!number) { setError('All sets are already logged. Undo a set before replacing it.'); return; }
        if (await perform({ ...session, plannedSets: sets }, 'SUBSTITUTE_EXERCISE', { blockId: active.exerciseId, replacementBlockId: blockId, name: item.name, prescription })) setSheet(null);
      }}><option value="">Choose exercise</option>{catalog.data?.map(e => <option key={e.id} value={e.id}>{e.name}</option>)}</select></label>
    </Sheet>}
    {sheet === 'finish' && <Sheet title="Finish workout" onClose={() => setSheet(null)}><form className="space-y-4" onSubmit={async e => {
      e.preventDefault(); const skipped = remaining.map(s => ({ id: crypto.randomUUID(), plannedSetId: s.id, blockId: s.exerciseId, exerciseName: s.exerciseName,
        setNumber: s.setNumber, plannedValue: s.targetValue, plannedUnit: s.targetUnit, completedReps: 0, status: 'SKIPPED' as const, usedBodyweightFallback: false, loggedAt: new Date().toISOString() }));
      const next: SessionDto = { ...session, status: 'COMPLETED', completedAt: new Date().toISOString(), setLogs: [...session.setLogs, ...skipped], deviceState: { restUntil: 0 },
        finishSignals: { rpe: rpe === '' ? undefined : Number(rpe), jointStress: stress ? stress as 'NONE' | 'MILD' | 'HIGH' : undefined, energy: energy ? energy as 'LOW' | 'NORMAL' | 'HIGH' : undefined } };
      if (await perform(next, 'COMPLETE_SESSION', { rpe: rpe === '' ? null : Number(rpe), jointStress: stress || null, energy: energy || null, notes: notes || null },
        skipped.map(l => ({ operation: 'LOG_SET' as const, body: { blockId: l.blockId, setNumber: l.setNumber, completedReps: 0, status: 'SKIPPED' } })))) {
        navigate(`/sessions/summary?sessionId=${session.id}`); void syncOfflineQueue();
      }
    }}>
      {!!remaining.length && <p className="warning-notice">{remaining.length} remaining sets will be marked skipped. Your completed sets are kept.</p>}
      <label className="block">RPE (how hard it felt, 1 easy to 10 maximum effort)<input className="form-input" type="number" min={1} max={10} value={rpe} onChange={e => setRpe(e.target.value)} /><small className="text-[var(--muted)]">Optional</small></label>
      <label className="block">Joint stress<select className="form-input" value={stress} onChange={e => setStress(e.target.value)}><option value="">Not reported</option><option value="NONE">None</option><option value="MILD">Mild</option><option value="HIGH">High</option></select></label>
      <label className="block">Energy<select className="form-input" value={energy} onChange={e => setEnergy(e.target.value)}><option value="">Not reported</option><option value="LOW">Low</option><option value="NORMAL">Normal</option><option value="HIGH">High</option></select></label>
      <label className="block">Notes<textarea className="form-input" value={notes} maxLength={2000} onChange={e => setNotes(e.target.value)} /></label>
      {error && <p role="alert" className="error-notice">{error}</p>}
      <button className="primary-button w-full" disabled={busy} type="submit">{busy ? 'Saving...' : remaining.length ? 'Skip remaining and finish' : 'Save workout'}</button>
    </form></Sheet>}
  </div>;
}

function NumberControl({ label, value, onChange, step, disabled }: { label: string; value: string; onChange: (v: string) => void; step: number; disabled: boolean }) {
  return <div className="number-control"><label>{label}<input type="number" inputMode={step === 1 ? 'numeric' : 'decimal'} step="any" min={0} aria-label={label} value={value} disabled={disabled} onChange={e => onChange(e.target.value)} /></label>
    <div><button type="button" className="icon-button" aria-label={`Decrease ${label}`} title={`Decrease ${label}`} disabled={disabled} onClick={() => onChange(String(Math.max(0, Math.round((Number(value) - step) * 1000) / 1000)))}><Minus /></button>
      <button type="button" className="icon-button" aria-label={`Increase ${label}`} title={`Increase ${label}`} disabled={disabled} onClick={() => onChange(String(Math.round((Number(value) + step) * 1000) / 1000))}><Plus /></button></div></div>;
}
function RestClock({ until, onAdjust }: { until: number; onAdjust: (delta: number | null) => Promise<void> }) {
  const [now, setNow] = useState(Date.now()); useEffect(() => { const id = setInterval(() => setNow(Date.now()), 500); return () => clearInterval(id); }, []);
  const seconds = Math.max(0, Math.ceil((until - now) / 1000));
  if (!seconds) return null;
  return <div className="rest-band" role="timer" aria-label="Rest timer"><Timer size={20} /><strong>{Math.floor(seconds / 60)}:{String(seconds % 60).padStart(2, '0')}</strong>
    <button className="text-button" onClick={() => void onAdjust(15)}>+15s</button><button className="icon-button" aria-label="Skip rest" title="Skip rest" onClick={() => void onAdjust(null)}><SkipForward /></button></div>;
}
