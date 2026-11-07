import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import type { NextTargetDto, NextTargetItemDto, SetPlan } from '../../shared/api/dtos';
import { useTemplatesQuery } from '../templates/hooks';
import { startStrengthSession } from './api';

function plans(item: NextTargetItemDto): SetPlan[] {
  return item.setPlans?.length ? item.setPlans : item.prescription ? Array.from({ length: item.targetSets ?? 1 }, (_, i) => ({
    setKey: `${item.id}:working:${i}`, prescription: item.prescription!,
  })) : [];
}
export function StrengthTargetDraft({ target }: { target: NextTargetDto }) {
  const templates = useTemplatesQuery(); const navigate = useNavigate();
  const [draft, setDraft] = useState<NextTargetDto>({ ...target, exerciseTargets: target.exerciseTargets.map(item => ({ ...item, setPlans: plans(item) })) });
  const [error, setError] = useState(''); const [busy, setBusy] = useState(false);
  const update = (id: string, index: number, field: 'loadKg' | 'repMin', value: number) => setDraft(current => ({
    ...current, exerciseTargets: current.exerciseTargets.map(item => item.id !== id ? item : { ...item,
      setPlans: item.setPlans!.map((plan, i) => i !== index ? plan : { ...plan, prescription: { ...plan.prescription, [field]: value } }) }),
  }));
  return <details className="border-y border-[var(--border)] py-4"><summary className="cursor-pointer font-bold">Use this target next time</summary>
    <div className="space-y-5 pt-4">{draft.exerciseTargets.filter(t => t.prescription).map(item => <section key={item.id}>
      <h4 className="font-semibold">{item.exerciseName}</h4>
      <p className="text-sm text-[var(--muted)]">Recommended → Your changes</p>
      {item.setPlans?.map((plan, i) => <div key={plan.setKey} className="draft-set-row">
        <p className="text-sm">Set {i + 1}<small className="block text-[var(--muted)]">{plans(target.exerciseTargets.find(t => t.id === item.id)!)[i]?.prescription.loadKg} kg × {plans(target.exerciseTargets.find(t => t.id === item.id)!)[i]?.prescription.repMin}</small></p>
        <label>Load kg<input className="form-input" type="number" inputMode="decimal" step="any" min={0} value={Number.isNaN(plan.prescription.loadKg) ? '' : plan.prescription.loadKg} onChange={e => update(item.id, i, 'loadKg', e.target.valueAsNumber)} /></label>
        <label>{plan.prescription.targetKind === 'DURATION' ? 'Seconds' : 'Reps'}<input className="form-input" type="number" inputMode="numeric" min={1} max={plan.prescription.repMax} value={Number.isNaN(plan.prescription.repMin) ? '' : plan.prescription.repMin} onChange={e => update(item.id, i, 'repMin', e.target.valueAsNumber)} /></label>
      </div>)}
    </section>)}
      {error && <p role="alert">{error}</p>}
      <button className="primary-button" type="button" disabled={busy} onClick={async () => {
        setBusy(true); setError(''); try {
          if (draft.exerciseTargets.some(t => t.setPlans?.some(({ prescription: p }) => !Number.isFinite(p.loadKg) || p.loadKg < 0 || p.loadKg > 2000 || !Number.isInteger(p.repMin) || p.repMin < 1 || p.repMin > p.repMax))) throw new Error('Check the draft targets.');
          const routine = templates.data?.find(t => t.id === draft.templateId); if (!routine) throw new Error('Wait for this routine to sync before applying its official target.');
          const session = await startStrengthSession(routine, draft); navigate(`/train/session?sessionId=${session.id}`);
        } catch (e) { setError(e instanceof Error ? e.message : 'Could not prepare workout.'); } finally { setBusy(false); }
      }}>Start with this draft</button>
    </div>
  </details>;
}
