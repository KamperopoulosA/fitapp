import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Archive, BookOpen, Pencil, Plus, Star } from 'lucide-react';
import type { ExerciseDto } from '../../../shared/api/dtos';
import { accountStorage } from '../../../shared/offline/accountScope';
import { listExercises, listSkillTracks } from '../api/exercisesApi';
import { CustomExerciseForm } from '../ExercisePicker';
import { saveCustomExercise } from '../api/customExercisesApi';
import { syncOfflineQueue } from '../../../shared/offline/syncOfflineQueue';

export function ExerciseLibraryPage() {
  const client = useQueryClient(); const query = useQuery({ queryKey: ['strength', 'catalog'], queryFn: () => listExercises({}) });
  const tracks = useQuery({ queryKey: ['skill-tracks'], queryFn: listSkillTracks });
  const [search, setSearch] = useState(''); const [modality, setModality] = useState(''); const [equipment, setEquipment] = useState(''); const [muscle, setMuscle] = useState('');
  const [collection, setCollection] = useState('all'); const [editing, setEditing] = useState<ExerciseDto | null | undefined>(); const [error, setError] = useState('');
  const [favorites, setFavorites] = useState<string[]>(JSON.parse(accountStorage.getItem('exercise.favorites') ?? '[]'));
  const recent: string[] = JSON.parse(accountStorage.getItem('exercise.recent') ?? '[]');
  const refresh = () => { void client.invalidateQueries({ queryKey: ['strength', 'catalog'] }); void syncOfflineQueue(); };
  const items = query.data?.filter(e => e.name.toLowerCase().includes(search.toLowerCase()) && (!modality || e.modality === modality) && (!equipment || e.equipment === equipment) && (!muscle || e.muscles.includes(muscle))
    && (collection === 'all' || collection === 'custom' && e.custom || collection === 'favorites' && favorites.includes(e.id) || collection === 'recent' && recent.includes(e.id)));
  return <div className="space-y-5"><div className="toolbar-band"><div><p className="section-kicker">Train</p><h1 className="page-title">Exercise library</h1></div>
    <button className="primary-button gap-2" onClick={() => setEditing(null)}><Plus size={20} />Exercise</button></div>
    <input className="form-input" type="search" aria-label="Search exercises" placeholder="Search exercises" value={search} onChange={e => setSearch(e.target.value)} />
    <label className="block text-sm">Collection<select className="form-input" value={collection} onChange={e => setCollection(e.target.value)}>{['all', 'favorites', 'recent', 'custom', 'skills'].map(v => <option value={v} key={v}>{v[0].toUpperCase() + v.slice(1)}</option>)}</select></label>
    {collection !== 'skills' && <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
      <label className="text-sm">Equipment needed<select className="form-input" value={equipment} onChange={e => setEquipment(e.target.value)}><option value="">Any equipment</option>{[...new Set(query.data?.map(e => e.equipment))].map(e => <option key={e} value={e}>{formatEquipment(e)}</option>)}</select></label>
      <label className="text-sm">Muscles worked<select className="form-input" value={muscle} onChange={e => setMuscle(e.target.value)}><option value="">All muscles</option>{[...new Set(query.data?.flatMap(e => e.muscles))].map(e => <option key={e}>{e}</option>)}</select></label>
      <label className="text-sm">Modality<select className="form-input" value={modality} onChange={e => setModality(e.target.value)}><option value="">All</option>{['WEIGHTED', 'BODYWEIGHT', 'SKILL', 'INTERVAL'].map(e => <option key={e}>{e}</option>)}</select></label>
    </div>}
    {query.isPending && <p role="status">Loading exercises...</p>}{(error || query.error) && <p role="alert" className="error-notice">{error || query.error?.message}</p>}
    {collection === 'skills' ? <div className="divide-y divide-[var(--border)]">{tracks.data?.map(track => <section key={track.id} className="py-4 space-y-2"><h2 className="font-semibold">{track.name}</h2><ol>{track.progressions.map(e => <li key={e.id}><Link className="min-h-12 flex items-center gap-2" to={`/exercises/${encodeURIComponent(e.id)}`}><BookOpen size={18} />{e.skillProgressionOrder}. {e.name}</Link></li>)}</ol></section>)}{!tracks.data?.length && <p>No skill tracks cached.</p>}</div>
      : <ul className="divide-y divide-[var(--border)]">{items?.map(item => <li key={item.id} className="flex gap-2 py-3 items-center">
        <Link className="flex-1 min-w-0 py-2" to={`/exercises/${encodeURIComponent(item.id)}`}><h2 className="font-semibold">{item.name}</h2>
          <p className="text-sm text-[var(--muted)]"><strong>Equipment:</strong> {formatEquipment(item.equipment)}</p>
          <p className="text-sm text-[var(--muted)]"><strong>Muscles:</strong> {item.muscles.join(', ') || 'Not specified'}</p>
        </Link>
        <div className="flex flex-wrap justify-end max-w-24"><button className="icon-button" title="Favorite" aria-label={`Favorite ${item.name}`} aria-pressed={favorites.includes(item.id)} onClick={() => {
          const next = favorites.includes(item.id) ? favorites.filter(id => id !== item.id) : [...favorites, item.id]; setFavorites(next); accountStorage.setItem('exercise.favorites', JSON.stringify(next));
        }}><Star size={19} fill={favorites.includes(item.id) ? 'currentColor' : 'none'} /></button>
        {item.custom && <><button className="icon-button" title="Edit exercise" aria-label={`Edit ${item.name}`} onClick={() => setEditing(item)}><Pencil size={18} /></button>
          <button className="icon-button" title="Archive exercise" aria-label={`Archive ${item.name}`} onClick={async () => { try {
            await saveCustomExercise({ name: item.name, movementFamily: item.movementFamily, equipment: item.equipment, muscles: item.muscles.join(','), instructions: item.instructions,
              bodyweightCapable: item.bodyweightCapable, loadCapable: item.loadCapable, archived: true }, item); refresh();
          } catch (e) { setError(String(e)); } }}><Archive size={18} /></button></>}
        </div></li>)}{!query.isPending && !items?.length && <li className="py-6 text-[var(--muted)]">No matching exercises.</li>}</ul>}
    {editing !== undefined && <CustomExerciseForm initial={editing ?? undefined} onClose={() => setEditing(undefined)} onSaved={refresh} />}
  </div>;
}

function formatEquipment(value: string) {
  return value.trim().toLowerCase() === 'bodyweight' ? 'None (bodyweight)' : value.split(',').map(item => item.trim()).filter(Boolean).join(', ') || 'Not specified';
}
