import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Plus, Star } from 'lucide-react';
import type { ExerciseDto } from '../../shared/api/dtos';
import { accountStorage } from '../../shared/offline/accountScope';
import { Sheet } from '../../shared/components/Sheet';
import { listExercises } from './api/exercisesApi';
import { saveCustomExercise } from './api/customExercisesApi';

export function ExercisePicker({ onSelect, onClose }: { onSelect: (exercise: ExerciseDto) => void; onClose: () => void }) {
  const catalog = useQuery({ queryKey: ['strength', 'catalog'], queryFn: () => listExercises({}) });
  const [search, setSearch] = useState(''); const [equipment, setEquipment] = useState(''); const [muscle, setMuscle] = useState(''); const [modality, setModality] = useState('');
  const [collection, setCollection] = useState('all'); const [create, setCreate] = useState(false);
  const [favorites, setFavorites] = useState<string[]>(JSON.parse(accountStorage.getItem('exercise.favorites') ?? '[]'));
  const recent: string[] = JSON.parse(accountStorage.getItem('exercise.recent') ?? '[]');
  const select = (item: ExerciseDto) => { accountStorage.setItem('exercise.recent', JSON.stringify([item.id, ...recent.filter(id => id !== item.id)].slice(0, 20))); onSelect(item); onClose(); };
  return <Sheet title="Choose exercise" full onClose={onClose}>
    <div className="space-y-3"><input className="form-input" type="search" autoFocus aria-label="Search exercises" placeholder="Search exercises" value={search} onChange={e => setSearch(e.target.value)} />
      <div className="segmented-control">{['all', 'favorites', 'recent'].map(value => <button key={value} className={`segmented-option ${collection === value ? 'segmented-option-active' : ''}`} onClick={() => setCollection(value)}>{value}</button>)}</div>
      <div className="grid grid-cols-2 gap-2"><label className="text-sm">Equipment<select className="form-input" value={equipment} onChange={e => setEquipment(e.target.value)}><option value="">All</option>{[...new Set(catalog.data?.map(e => e.equipment))].map(v => <option key={v}>{v}</option>)}</select></label>
        <label className="text-sm">Muscle<select className="form-input" value={muscle} onChange={e => setMuscle(e.target.value)}><option value="">All</option>{[...new Set(catalog.data?.flatMap(e => e.muscles))].map(v => <option key={v}>{v}</option>)}</select></label></div>
      <label className="block text-sm">Modality<select className="form-input" value={modality} onChange={e => setModality(e.target.value)}><option value="">All</option>{['WEIGHTED', 'BODYWEIGHT', 'SKILL', 'INTERVAL'].map(m => <option key={m}>{m}</option>)}</select></label>
      <button className="secondary-button w-full gap-2" onClick={() => setCreate(true)}><Plus size={19} />Custom exercise</button>
      {catalog.isError && <p role="alert">{catalog.error.message}</p>}
      <ul className="divide-y divide-[var(--border)]">{catalog.data?.filter(e => !e.archived && e.name.toLowerCase().includes(search.toLowerCase()) && (!equipment || e.equipment === equipment) && (!muscle || e.muscles.includes(muscle)) && (!modality || e.modality === modality)
        && (collection === 'all' || (collection === 'favorites' ? favorites : recent).includes(e.id))).map(item => <li className="flex items-center gap-2" key={item.id}>
        <button className="flex-1 min-w-0 py-4 text-left" onClick={() => select(item)}><strong className="block">{item.name}</strong><span className="text-sm text-[var(--muted)]">{item.equipment}</span></button>
        <button className="icon-button" title="Favorite" aria-label={`Favorite ${item.name}`} aria-pressed={favorites.includes(item.id)} onClick={() => {
          const next = favorites.includes(item.id) ? favorites.filter(id => id !== item.id) : [...favorites, item.id]; setFavorites(next); accountStorage.setItem('exercise.favorites', JSON.stringify(next));
        }}><Star size={20} fill={favorites.includes(item.id) ? 'currentColor' : 'none'} /></button></li>)}</ul>
      {!catalog.isPending && !catalog.data?.length && <p>No cached exercises. Create a custom exercise.</p>}
    </div>
    {create && <CustomExerciseForm onClose={() => setCreate(false)} onSaved={select} />}
  </Sheet>;
}

export function CustomExerciseForm({ initial, onClose, onSaved }: { initial?: ExerciseDto; onClose: () => void; onSaved: (e: ExerciseDto) => void }) {
  const [name, setName] = useState(initial?.name ?? ''); const [equipment, setEquipment] = useState(initial?.equipment ?? 'bodyweight');
  const [muscles, setMuscles] = useState(initial?.muscles.join(', ') ?? ''); const [instructions, setInstructions] = useState(initial?.instructions ?? '');
  const [load, setLoad] = useState(initial?.loadCapable ?? false); const [busy, setBusy] = useState(false); const [error, setError] = useState('');
  return <Sheet title={initial ? 'Edit exercise' : 'Custom exercise'} onClose={onClose}><form className="space-y-4" onSubmit={async e => {
    e.preventDefault(); setBusy(true); setError(''); try {
      const result = await saveCustomExercise({ name: name.trim(), movementFamily: initial?.movementFamily ?? name.trim(), equipment: equipment.trim(), muscles,
        instructions, bodyweightCapable: !load, loadCapable: load }, initial); onSaved(result); onClose();
    } catch (e) { setError(e instanceof Error ? e.message : 'Exercise was not saved.'); } finally { setBusy(false); }
  }}>
    <label className="block">Exercise name<input className="form-input" required maxLength={180} value={name} onChange={e => setName(e.target.value)} /></label>
    <label className="block">Equipment<input className="form-input" required maxLength={180} value={equipment} onChange={e => setEquipment(e.target.value)} /></label>
    <label className="block">Muscles<input className="form-input" maxLength={500} value={muscles} onChange={e => setMuscles(e.target.value)} /></label>
    <label className="block">Instructions<textarea className="form-input" maxLength={4000} value={instructions} onChange={e => setInstructions(e.target.value)} /></label>
    <label className="flex items-center gap-3 min-h-12"><input type="checkbox" checked={load} onChange={e => setLoad(e.target.checked)} />External load / assistance</label>
    {error && <p role="alert" className="error-notice">{error}</p>}<button type="submit" className="primary-button w-full" disabled={busy}>{busy ? 'Saving...' : 'Save exercise'}</button>
  </form></Sheet>;
}
