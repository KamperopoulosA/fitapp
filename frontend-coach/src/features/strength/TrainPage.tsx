import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useQueryClient } from '@tanstack/react-query';
import { BookOpen, Copy, Pencil, Play, Plus, Timer } from 'lucide-react';
import { useStartSessionMutation, useTemplatesQuery } from '../templates/hooks';
import type { WorkoutTemplate } from '../templates/types';
import { RoutineEditor } from './RoutineEditor';
import { startStrengthSession } from './api';

export function TrainPage() {
  const query = useTemplatesQuery(); const client = useQueryClient(); const navigate = useNavigate();
  const timedStart = useStartSessionMutation();
  const [form, setForm] = useState<{ initial?: WorkoutTemplate; duplicate?: boolean } | null>(null);
  const [search, setSearch] = useState(''); const [error, setError] = useState(''); const [busy, setBusy] = useState(false);
  const visibleRoutines = query.data?.filter(t => t.name.toLowerCase().includes(search.trim().toLowerCase())) ?? [];
  return <div className="space-y-5"><div className="toolbar-band"><div><p className="section-kicker">Train</p><h1 className="page-title">Your routines</h1></div>
    <div className="flex flex-wrap gap-2"><Link to="/exercises" className="secondary-button gap-2"><BookOpen size={18} />Exercises</Link>
      <button className="primary-button gap-2" type="button" onClick={() => setForm({})}><Plus size={18} />New strength routine</button></div></div>
    <input type="search" className="form-input max-w-md" aria-label="Search routines" placeholder="Search routines" value={search} onChange={e => setSearch(e.target.value)} />
    {query.isPending && <p role="status">Loading routines...</p>}
    {query.isError && <div className="error-notice"><p role="alert">{query.error.message}</p><button className="secondary-button mt-2" type="button" onClick={() => void query.refetch()}>Retry</button></div>}
    {(error || timedStart.error) && <p role="alert" className="error-notice">{error || timedStart.error?.message}</p>}
    <div className="routine-list divide-y divide-[var(--border)]">{visibleRoutines.map(template => <article key={template.id} className="py-5">
      <div className="flex items-start justify-between gap-3"><div className="min-w-0"><h3 className="font-bold text-xl break-words">{template.name}</h3>
        <p className="text-sm text-[var(--muted)]">{template.workoutMode === 'STRENGTH' ? 'Strength' : 'Timed'} · {template.plannedSets} sets · {template.durationMinutes} min</p></div>
        {template.workoutMode === 'STRENGTH' && <div className="flex gap-2">
          <button className="icon-button" type="button" aria-label={`Edit ${template.name}`} title="Edit routine" onClick={() => setForm({ initial: template })}><Pencil size={19} /></button>
          <button className="icon-button" type="button" aria-label={`Duplicate ${template.name}`} title="Duplicate routine" onClick={() => setForm({ initial: template, duplicate: true })}><Copy size={19} /></button></div>}
      </div>
      <p className="mt-2 text-sm break-words">{template.exercises.map(e => e.name).join(' · ')}</p>
      <button type="button" className="primary-button gap-2" disabled={busy || timedStart.isPending} onClick={async () => {
        if (template.workoutMode !== 'STRENGTH') { timedStart.mutate(template); return; }
        setBusy(true); setError('');
        try { const session = await startStrengthSession(template); navigate(`${session.workoutMode === 'STRENGTH' ? '/train/session' : '/sessions/new'}?sessionId=${session.id}`); }
        catch (e) { setError(e instanceof Error ? e.message : 'Could not start workout.'); } finally { setBusy(false); }
      }}><Play size={18} />Start workout</button>
    </article>)}</div>
    {query.isSuccess && !query.data.length && <p>Create your first routine to get started.</p>}
    {query.isSuccess && !!query.data.length && !visibleRoutines.length && <p>No routines match your search.</p>}
    <Link className="secondary-button gap-2" to="/routines"><Timer size={18} />Timed routines</Link>
    {form && <RoutineEditor {...form} onClose={() => setForm(null)} onSaved={() => { void client.invalidateQueries({ queryKey: ['templates'] }); }} />}
  </div>;
}
