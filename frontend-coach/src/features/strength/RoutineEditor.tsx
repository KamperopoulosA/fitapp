import { useState } from 'react';
import { ArrowDown, ArrowUp, Link2, Plus, Search, Trash2 } from 'lucide-react';
import { useQuery } from '@tanstack/react-query';
import type { ExerciseDto, SetPlan, SetPrescription } from '../../shared/api/dtos';
import { accountId, accountStorage } from '../../shared/offline/accountScope';
import { Sheet } from '../../shared/components/Sheet';
import { ExercisePicker } from '../exercises/ExercisePicker';
import { listExercises } from '../exercises/api/exercisesApi';
import { saveCustomExercise } from '../exercises/api/customExercisesApi';
import { createTemplate, updateTemplate, type CreateTemplateInput } from '../templates/api/templatesApi';
import type { WorkoutTemplate } from '../templates/types';
import { syncOfflineQueue } from '../../shared/offline/syncOfflineQueue';
import { getCachedExerciseCatalog } from '../../shared/offline/offlineDb';

type Entry = { id: string; name: string; prescription: SetPrescription; plans: SetPlan[]; groupId?: string; groupRestSeconds?: number };
function blank(): Entry {
  const prescription: SetPrescription = { exerciseIdentity: `custom:${accountId()}:${crypto.randomUUID()}`, equipment: 'bodyweight', grip: '',
    loadType: 'EXTERNAL', setRole: 'WORKING', targetKind: 'REP_RANGE', repMin: 6, repMax: 8, loadKg: 20, loadIncrementKg: 2.5, restSeconds: 90, strategy: 'DOUBLE_PROGRESSION' };
  return { id: crypto.randomUUID(), name: '', prescription, plans: Array.from({ length: 3 }, () => ({ setKey: crypto.randomUUID(), prescription: { ...prescription } })) };
}
export function RoutineEditor({ initial, duplicate, onClose, onSaved }: { initial?: WorkoutTemplate; duplicate?: boolean; onClose: () => void; onSaved: () => void }) {
  const [name, setName] = useState(initial ? initial.name + (duplicate ? ' copy' : '') : '');
  const [rows, setRows] = useState<Entry[]>(initial?.exercises.map(e => {
    const prescription = e.prescription ?? blank().prescription;
    return { id: duplicate ? crypto.randomUUID() : e.id, name: e.name, prescription, groupId: e.groupId, groupRestSeconds: e.groupRestSeconds,
      plans: e.setPlans?.length ? e.setPlans.map(p => ({ ...p, setKey: duplicate ? crypto.randomUUID() : p.setKey })) : Array.from({ length: e.sets + (e.warmupSets ?? 0) }, (_, i) => ({ setKey: crypto.randomUUID(), prescription: { ...prescription, setRole: i < (e.warmupSets ?? 0) ? 'WARMUP' : 'WORKING', loadKg: i < (e.warmupSets ?? 0) ? Math.round(prescription.loadKg / 2 * 1000) / 1000 : prescription.loadKg } })) };
  }) ?? [blank()]);
  const [advanced, setAdvanced] = useState(false); const [picker, setPicker] = useState<number | null>(null); const [busy, setBusy] = useState(false); const [error, setError] = useState('');
  const catalog = useQuery({ queryKey: ['strength', 'catalog'], queryFn: () => listExercises({}) });
  const factor = accountStorage.getItem('loadUnit') === 'lb' ? 2.2046226218 : 1; const unit = factor === 1 ? 'kg' : 'lb';
  const update = (index: number, patch: Partial<Entry>) => setRows(current => current.map((r, i) => i === index ? { ...r, ...patch } : r));
  const prescribe = (index: number, patch: Partial<SetPrescription>) => setRows(current => current.map((row, i) => i === index ? {
    ...row, prescription: { ...row.prescription, ...patch }, plans: row.plans.map(p => ({ ...p, prescription: { ...p.prescription, ...patch } })) } : row));
  const resize = (index: number, role: SetPrescription['setRole'], count: number) => {
    if (!Number.isInteger(count) || count < 0 || count > 30) return;
    setRows(current => current.map((row, i) => {
      if (i !== index) return row;
      const existing = row.plans.filter(p => p.prescription.setRole === role);
      const plans = Array.from({ length: count }, (_, n) => existing[n] ?? { setKey: crypto.randomUUID(), prescription: { ...row.prescription, setRole: role, loadKg: role === 'WARMUP' ? Math.round(row.prescription.loadKg / 2 * 1000) / 1000 : row.prescription.loadKg } });
      return { ...row, plans: [...(role === 'WARMUP' ? plans : row.plans.filter(p => p.prescription.setRole === 'WARMUP')), ...(role === 'WORKING' ? plans : row.plans.filter(p => p.prescription.setRole === 'WORKING')), ...row.plans.filter(p => p.prescription.setRole === 'BACKOFF')] };
    }));
  };
  const choose = (index: number, item: ExerciseDto) => { const row = rows[index]; const patch = { exerciseIdentity: item.id, equipment: item.equipment, grip: '', loadType: item.loadCapable ? 'EXTERNAL' as const : 'BODYWEIGHT' as const, loadKg: item.loadCapable ? row.prescription.loadKg : 0 };
    update(index, { name: item.name, prescription: { ...row.prescription, ...patch }, plans: row.plans.map(p => ({ ...p, prescription: { ...p.prescription, ...patch } })) }); };
  return <Sheet title={initial && !duplicate ? 'Edit routine' : 'New strength routine'} full onClose={onClose}>
    <form className="space-y-5" onSubmit={async e => {
      e.preventDefault(); setBusy(true); setError('');
      try {
        if (!name.trim() || rows.some(r => !r.name.trim() || !r.plans.some(p => p.prescription.setRole === 'WORKING'))) throw new Error('Name each exercise and add at least one working set.');
        const cached = await getCachedExerciseCatalog();
        for (const row of rows) if (row.prescription.exerciseIdentity.startsWith('custom:') && ![...(catalog.data ?? []), ...cached].some(e => e.id === row.prescription.exerciseIdentity)) {
          await saveCustomExercise({ id: row.prescription.exerciseIdentity, name: row.name, equipment: row.prescription.equipment || 'bodyweight', movementFamily: row.name, muscles: '', instructions: '', bodyweightCapable: row.prescription.loadType === 'BODYWEIGHT', loadCapable: row.prescription.loadType !== 'BODYWEIGHT' });
        }
        const input: CreateTemplateInput = { name: name.trim(), category: initial?.category.toUpperCase() as 'PUSH' | 'PULL' | 'LEGS' ?? 'PUSH', focus: 'Strength', workoutMode: 'STRENGTH', intervalType: 'DENSITY', estimatedDurationMinutes: 30, workSeconds: 60, restSeconds: 90,
          exercises: rows.map(r => ({ entryId: r.id, name: r.name, prescription: r.prescription, setPlans: r.plans, groupId: r.groupId, groupRestSeconds: r.groupRestSeconds,
            sets: r.plans.filter(p => p.prescription.setRole === 'WORKING').length, warmupSets: r.plans.filter(p => p.prescription.setRole === 'WARMUP').length,
            targetValue: r.prescription.repMin, targetUnit: r.prescription.targetKind === 'DURATION' ? 'SECONDS' : 'REPS', intervalLabel: 'Strength', progressionProfile: 'GENERAL', exerciseFamily: r.name, variationName: r.name, variationRank: 0, defaultLoadKg: r.prescription.loadKg, benchmarkEligible: false })) };
        if (initial && !duplicate) await updateTemplate(initial.id, input); else await createTemplate(input);
        onSaved(); onClose(); void syncOfflineQueue().then(onSaved);
      } catch (e) { setError(e instanceof Error ? e.message : 'Routine was not saved.'); } finally { setBusy(false); }
    }}>
      <label className="block font-semibold">Routine name<input className="form-input" required value={name} onChange={e => setName(e.target.value)} /></label>
      <div className="segmented-control">{[false, true].map(value => <button type="button" key={String(value)} className={`segmented-option ${advanced === value ? 'segmented-option-active' : ''}`} onClick={() => setAdvanced(value)}>{value ? 'Advanced' : 'Simple'}</button>)}</div>
      {rows.map((row, index) => <fieldset className="border-t border-[var(--border)] pt-4 space-y-3" key={row.id}>
        <div className="flex items-center justify-between"><legend className="font-semibold">Exercise {index + 1}{row.groupId ? ' · Superset' : ''}</legend><div className="flex">
          <button className="icon-button" type="button" title="Move up" aria-label="Move up" disabled={!index} onClick={() => setRows(current => { const copy = [...current]; [copy[index - 1], copy[index]] = [copy[index], copy[index - 1]]; return copy; })}><ArrowUp size={19} /></button>
          <button className="icon-button" type="button" title="Move down" aria-label="Move down" disabled={index === rows.length - 1} onClick={() => setRows(current => { const copy = [...current]; [copy[index + 1], copy[index]] = [copy[index], copy[index + 1]]; return copy; })}><ArrowDown size={19} /></button>
          <button className="icon-button" type="button" title="Remove exercise" aria-label="Remove exercise" disabled={rows.length === 1} onClick={() => setRows(current => current.filter(r => r.id !== row.id).map(r => r.groupId === row.groupId && row.groupId ? { ...r, groupId: undefined, groupRestSeconds: undefined } : r))}><Trash2 size={19} /></button></div></div>
        <button className="secondary-button w-full justify-between gap-2" type="button" onClick={() => setPicker(index)}><span>{row.name || 'Choose exercise'}</span><Search size={19} /></button>
        <div className="grid grid-cols-2 gap-3"><Numeric label="Working sets" value={row.plans.filter(p => p.prescription.setRole === 'WORKING').length} min={1} max={30} onChange={n => resize(index, 'WORKING', n)} />
          <Numeric label="Warm-up sets" value={row.plans.filter(p => p.prescription.setRole === 'WARMUP').length} min={0} max={5} onChange={n => resize(index, 'WARMUP', n)} />
          <Numeric label="Min reps / seconds" value={row.prescription.repMin} min={1} onChange={n => prescribe(index, { repMin: n, repMax: Math.max(n, row.prescription.repMax) })} />
          <Numeric label="Max reps / seconds" value={row.prescription.repMax} min={row.prescription.repMin} onChange={n => prescribe(index, { repMax: n })} />
          <Numeric label={`Load ${unit}`} value={row.prescription.loadKg * factor} min={0} step="any" onChange={n => prescribe(index, { loadKg: Math.round(n / factor * 1000) / 1000 })} />
          <Numeric label="Rest seconds" value={row.prescription.restSeconds} min={0} max={1800} onChange={n => prescribe(index, { restSeconds: n })} /></div>
        <button className="secondary-button gap-2" type="button" disabled={!row.groupId && (index === rows.length - 1 || !!rows[index + 1]?.groupId)} onClick={() => {
          if (row.groupId) setRows(current => current.map(r => r.groupId === row.groupId ? { ...r, groupId: undefined, groupRestSeconds: undefined } : r));
          else { const id = crypto.randomUUID(); setRows(current => current.map((r, i) => i === index || i === index + 1 ? { ...r, groupId: id, groupRestSeconds: 90 } : r)); }
        }}><Link2 size={18} />{row.groupId ? 'Remove superset' : 'Pair with next exercise (superset)'}</button>
        {row.groupId && <Numeric label="Superset rest seconds" value={row.groupRestSeconds ?? 90} min={0} max={1800} onChange={n => setRows(current => current.map(r => r.groupId === row.groupId ? { ...r, groupRestSeconds: n } : r))} />}
        {advanced && <div className="space-y-3">
          <div className="grid grid-cols-2 gap-3"><Numeric label={`Increment ${unit}`} value={row.prescription.loadIncrementKg * factor} min={0.001} step="any" onChange={n => prescribe(index, { loadIncrementKg: Math.round(n / factor * 1000) / 1000 })} />
            <label>Load type<select className="form-input" value={row.prescription.loadType} onChange={e => prescribe(index, { loadType: e.target.value as SetPrescription['loadType'] })}>{['EXTERNAL', 'BODYWEIGHT', 'ASSISTANCE'].map(v => <option key={v}>{v}</option>)}</select></label>
            <label>Target<select className="form-input" value={row.prescription.targetKind} onChange={e => prescribe(index, { targetKind: e.target.value as SetPrescription['targetKind'], ...(e.target.value === 'DURATION' ? { strategy: 'HOLD_TIME' as const } : {}) })}>{['FIXED_REPS', 'REP_RANGE', 'AMRAP', 'DURATION'].map(v => <option key={v}>{v}</option>)}</select></label>
            <label>Progression<select className="form-input" value={row.prescription.strategy} onChange={e => prescribe(index, { strategy: e.target.value as SetPrescription['strategy'] })}>{['DOUBLE_PROGRESSION', 'FIXED_REPS_LOAD', 'REP_PROGRESSION', 'HOLD_TIME', 'MAINTENANCE'].map(v => <option key={v}>{v}</option>)}</select></label>
            <label>Equipment<input className="form-input" value={row.prescription.equipment} onChange={e => prescribe(index, { equipment: e.target.value })} /></label><label>Grip / variation<input className="form-input" value={row.prescription.grip} onChange={e => prescribe(index, { grip: e.target.value })} /></label></div>
          {row.plans.map((p, n) => <div key={p.setKey} className="set-plan-row"><label>Set {n + 1}<select className="form-input" value={p.prescription.setRole} onChange={e => update(index, { plans: row.plans.map(item => item === p ? { ...item, prescription: { ...item.prescription, setRole: e.target.value as SetPrescription['setRole'] } } : item) })}>{['WARMUP', 'WORKING', 'BACKOFF'].map(v => <option key={v}>{v}</option>)}</select></label>
            <Numeric label={unit} value={p.prescription.loadKg * factor} min={0} step="any" onChange={n => update(index, { plans: row.plans.map(item => item === p ? { ...item, prescription: { ...item.prescription, loadKg: Math.round(n / factor * 1000) / 1000 } } : item) })} />
            <Numeric label="Min" value={p.prescription.repMin} min={1} onChange={n => update(index, { plans: row.plans.map(item => item === p ? { ...item, prescription: { ...item.prescription, repMin: n, repMax: Math.max(n, item.prescription.repMax) } } : item) })} />
            <Numeric label="Max" value={p.prescription.repMax} min={p.prescription.repMin} onChange={n => update(index, { plans: row.plans.map(item => item === p ? { ...item, prescription: { ...item.prescription, repMax: n } } : item) })} />
            <Numeric label="Rest" value={p.prescription.restSeconds} min={0} onChange={n => update(index, { plans: row.plans.map(item => item === p ? { ...item, prescription: { ...item.prescription, restSeconds: n } } : item) })} />
            <label>RIR<input className="form-input" type="number" min={0} max={10} value={p.targetRir ?? ''} onChange={e => update(index, { plans: row.plans.map(item => item === p ? { ...item, targetRir: e.target.value === '' ? undefined : e.target.valueAsNumber } : item) })} /></label>
            <button className="icon-button" type="button" title="Remove set" aria-label={`Remove set ${n + 1}`} onClick={() => update(index, { plans: row.plans.filter(item => item !== p) })}><Trash2 size={18} /></button></div>)}
          <button className="secondary-button gap-2" type="button" onClick={() => update(index, { plans: [...row.plans, { setKey: crypto.randomUUID(), prescription: { ...row.prescription, setRole: 'BACKOFF', loadKg: Math.round(row.prescription.loadKg * .8 * 1000) / 1000 } }] })}><Plus size={18} />Backoff set</button>
        </div>}
      </fieldset>)}
      <button type="button" className="secondary-button gap-2" onClick={() => setRows(current => [...current, blank()])}><Plus size={18} />Exercise</button>
      {error && <p role="alert" className="error-notice">{error}</p>}
      <div className="editor-dock"><button type="submit" className="primary-button w-full" disabled={busy}>{busy ? 'Saving...' : 'Save routine'}</button></div>
    </form>
    {picker !== null && <ExercisePicker onClose={() => setPicker(null)} onSelect={exercise => choose(picker, exercise)} />}
  </Sheet>;
}
function Numeric({ label, value, onChange, min, max, step = 1 }: { label: string; value: number; onChange: (n: number) => void; min: number; max?: number; step?: number | string }) {
  return <label className="min-w-0 text-sm">{label}<input className="form-input" type="number" inputMode="decimal" required min={min} max={max} step={step} value={Number.isFinite(value) ? value : ''} onChange={e => onChange(e.target.valueAsNumber)} /></label>;
}
