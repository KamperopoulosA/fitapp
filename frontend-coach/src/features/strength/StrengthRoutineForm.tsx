import { useState } from 'react';
import { ArrowDown, ArrowUp, Plus, Trash2, X } from 'lucide-react';
import { useQuery } from '@tanstack/react-query';
import type { ExerciseDto, SetPrescription } from '../../shared/api/dtos';
import { accountId } from '../../shared/offline/accountScope';
import { createTemplate, updateTemplate, type CreateTemplateInput } from '../templates/api/templatesApi';
import type { WorkoutTemplate } from '../templates/types';
import { syncOfflineQueue } from '../../shared/offline/syncOfflineQueue';
import { listExercises } from '../exercises/api/exercisesApi';

type Row = { name: string; sets: number; warmupSets: number; prescription: SetPrescription };
const newRow = (): Row => ({ name: '', sets: 3, warmupSets: 0, prescription: {
  exerciseIdentity: `custom:${accountId()}:${crypto.randomUUID()}`, equipment: '', grip: '', loadType: 'EXTERNAL',
  setRole: 'WORKING', targetKind: 'REP_RANGE', repMin: 6, repMax: 8, loadKg: 20, loadIncrementKg: 2.5, restSeconds: 90, strategy: 'DOUBLE_PROGRESSION',
} });

export function StrengthRoutineForm({ initial, duplicate, onClose, onSaved }: {
  initial?: WorkoutTemplate; duplicate?: boolean; onClose: () => void; onSaved: () => void;
}) {
  const [name, setName] = useState(initial ? initial.name + (duplicate ? ' copy' : '') : '');
  const [rows, setRows] = useState<Row[]>(initial?.exercises.map(e => ({ name: e.name, sets: e.sets, warmupSets: e.warmupSets ?? 0,
    prescription: e.prescription ?? newRow().prescription })) ?? [newRow()]);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const catalog = useQuery({ queryKey: ['strength', 'catalog'], queryFn: () => listExercises({}) });
  const change = (index: number, patch: Partial<Row>) => setRows(current => current.map((r, i) => i === index ? { ...r, ...patch } : r));
  const prescribe = (index: number, patch: Partial<SetPrescription>) => change(index, { prescription: { ...rows[index].prescription, ...patch } });
  const reorder = (index: number, step: number) => setRows(current => {
    const result = [...current]; [result[index], result[index + step]] = [result[index + step], result[index]]; return result;
  });
  const selectExercise = (index: number, item: ExerciseDto) => change(index, { name: item.name,
    prescription: { ...rows[index].prescription, exerciseIdentity: item.id, equipment: item.equipment,
      loadType: item.loadCapable ? 'EXTERNAL' : 'BODYWEIGHT' } });
  return <div role="dialog" aria-modal="true" aria-label="Strength routine" className="fixed inset-0 z-50 overflow-y-auto bg-black/50 p-3 sm:p-8">
    <form className="mx-auto max-w-3xl space-y-5 rounded-lg bg-[var(--surface)] p-4 sm:p-6" onSubmit={async event => {
      event.preventDefault(); setError(''); setSaving(true);
      try {
        if (!name.trim() || rows.some(r => !r.name.trim())) throw new Error('Name the routine and each exercise.');
        const input: CreateTemplateInput = { name: name.trim(), category: 'PUSH', focus: 'Strength training', workoutMode: 'STRENGTH',
          intervalType: 'DENSITY', estimatedDurationMinutes: 30, workSeconds: 60, restSeconds: 90,
          exercises: rows.map(r => ({ name: r.name.trim(), sets: r.sets, warmupSets: r.warmupSets, targetValue: r.prescription.repMin,
            targetUnit: r.prescription.targetKind === 'DURATION' ? 'SECONDS' : 'REPS', intervalLabel: 'Strength', progressionProfile: 'GENERAL',
            exerciseFamily: r.name, variationName: r.name, variationRank: 0, defaultLoadKg: r.prescription.loadKg,
            benchmarkEligible: false, prescription: r.prescription })) };
        if (initial && !duplicate) await updateTemplate(initial.id, input); else await createTemplate(input);
        onSaved(); void syncOfflineQueue().then(onSaved); onClose();
      } catch (e) { setError(e instanceof Error ? e.message : 'Routine could not be saved.'); }
      finally { setSaving(false); }
    }}>
      <div className="flex items-center justify-between"><h2 className="text-xl font-bold">{initial && !duplicate ? 'Edit routine' : 'New strength routine'}</h2>
        <button type="button" aria-label="Close" title="Close" onClick={onClose}><X /></button></div>
      <label className="block font-semibold">Routine name<input className="form-input" value={name} onChange={e => setName(e.target.value)} required /></label>
      {rows.map((row, i) => <fieldset key={i} className="space-y-3 border-t border-[var(--border)] pt-4">
        <div className="flex items-center justify-between"><legend className="font-semibold">Exercise {i + 1}</legend><div className="flex gap-2">
          <button type="button" title="Move up" aria-label="Move up" disabled={!i} onClick={() => reorder(i, -1)}><ArrowUp size={20} /></button>
          <button type="button" title="Move down" aria-label="Move down" disabled={i === rows.length - 1} onClick={() => reorder(i, 1)}><ArrowDown size={20} /></button>
          <button type="button" title="Remove exercise" aria-label="Remove exercise" disabled={rows.length === 1} onClick={() => setRows(rows.filter((_, n) => n !== i))}><Trash2 size={20} /></button></div></div>
        <label className="block">Exercise name<input className="form-input" value={row.name} required onChange={e => {
          const match = catalog.data?.find(item => item.name.toLowerCase() === e.target.value.toLowerCase());
          if (match) selectExercise(i, match);
          else change(i, { name: e.target.value, prescription: { ...row.prescription,
            exerciseIdentity: row.prescription.exerciseIdentity.startsWith('custom:') ? row.prescription.exerciseIdentity : newRow().prescription.exerciseIdentity } });
        }} list={`exercises-${i}`} /><datalist id={`exercises-${i}`}>{catalog.data?.map(item => <option key={item.id} value={item.name} />)}</datalist></label>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <Numeric label="Working sets" value={row.sets} min={1} max={30} onChange={sets => change(i, { sets })} />
          <Numeric label="Warm-up sets" value={row.warmupSets} min={0} max={5} onChange={warmupSets => change(i, { warmupSets })} />
          <Numeric label="Min reps / seconds" value={row.prescription.repMin} min={1} onChange={repMin => prescribe(i, { repMin })} />
          <Numeric label="Max reps / seconds" value={row.prescription.repMax} min={row.prescription.repMin} onChange={repMax => prescribe(i, { repMax })} />
          <Numeric label="Load kg" value={row.prescription.loadKg} min={0} step={0.25} onChange={loadKg => prescribe(i, { loadKg })} />
          <Numeric label="Increment kg" value={row.prescription.loadIncrementKg} min={0.25} step={0.25} onChange={loadIncrementKg => prescribe(i, { loadIncrementKg })} />
          <Numeric label="Rest seconds" value={row.prescription.restSeconds} min={0} max={1800} onChange={restSeconds => prescribe(i, { restSeconds })} />
          <label>Load type<select className="form-input" value={row.prescription.loadType} onChange={e => prescribe(i, { loadType: e.target.value as SetPrescription['loadType'] })}>
            <option value="EXTERNAL">External weight</option><option value="BODYWEIGHT">Bodyweight</option><option value="ASSISTANCE">Assistance</option></select></label>
          <label>Target<select className="form-input" value={row.prescription.targetKind} onChange={e => prescribe(i, { targetKind: e.target.value as SetPrescription['targetKind'],
            ...(e.target.value === 'DURATION' ? { strategy: 'HOLD_TIME' as const } : e.target.value === 'FIXED_REPS' ? { repMax: row.prescription.repMin, strategy: 'FIXED_REPS_LOAD' as const } : {}) })}>
            {['FIXED_REPS', 'REP_RANGE', 'AMRAP', 'DURATION'].map(value => <option key={value}>{value}</option>)}</select></label>
          <label>Progression<select className="form-input" value={row.prescription.strategy} onChange={e => prescribe(i, { strategy: e.target.value as SetPrescription['strategy'] })}>
            {['DOUBLE_PROGRESSION', 'FIXED_REPS_LOAD', 'REP_PROGRESSION', 'HOLD_TIME', 'MAINTENANCE'].map(value => <option key={value}>{value}</option>)}</select></label>
          <label>Equipment<input className="form-input" value={row.prescription.equipment} onChange={e => prescribe(i, { equipment: e.target.value })} /></label>
          <label>Grip / variation<input className="form-input" value={row.prescription.grip} onChange={e => prescribe(i, { grip: e.target.value })} /></label>
        </div>
      </fieldset>)}
      <button type="button" className="secondary-button gap-2" onClick={() => setRows([...rows, newRow()])}><Plus size={18} />Exercise</button>
      {error && <p role="alert" className="text-red-600">{error}</p>}
      <button type="submit" className="primary-button w-full" disabled={saving}>{saving ? 'Saving...' : 'Save routine'}</button>
    </form>
  </div>;
}
function Numeric({ label, value, onChange, min, max, step = 1 }: { label: string; value: number; onChange: (n: number) => void; min: number; max?: number; step?: number }) {
  return <label className="min-w-0">{label}<input className="form-input" type="number" inputMode="decimal" required min={min} max={max} step={step} value={value} onChange={e => onChange(e.target.valueAsNumber)} /></label>;
}
