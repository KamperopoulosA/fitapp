import { useQuery } from '@tanstack/react-query';
import { getDashboard, getTrends } from './workspaceApi';
import { Link } from 'react-router-dom';

export function StrengthProgressPanel() {
  const query = useQuery({ queryKey: ['strength-trends'], queryFn: getTrends });
  const dashboard = useQuery({ queryKey: ['training-dashboard'], queryFn: getDashboard });
  return <section className="space-y-5"><div className="flex flex-wrap items-center justify-between gap-3"><h3 className="text-xl font-bold">Strength progress</h3><Link className="secondary-button" to="/history">History</Link></div>
    {dashboard.data && <p>{dashboard.data.completedThisWeek} workouts this week / {dashboard.data.weeklyGoal} planned goal</p>}
    {query.isPending && <p>Loading trends...</p>}{query.isError && <p role="alert">{query.error.message}</p>}
    {!query.isPending && !query.data?.length && <p>Complete a strength workout to see exercise trends.</p>}
    {query.data?.map(trend => {
      const points = [...trend.points].reverse().slice(-12); const weighted = trend.loadType === 'EXTERNAL'; const timed = trend.targetKind === 'DURATION';
      const value = (p: typeof points[number]) => weighted ? p.heaviestKg : timed ? p.seconds : p.reps;
      const maximum = Math.max(1, ...points.map(value));
      return <section key={trend.comparisonKey} className="border-t border-[var(--border)] pt-4 space-y-3"><h4 className="font-semibold">{trend.name}</h4>
        <p className="text-sm text-[var(--muted)]">{weighted ? 'Heaviest working load (kg)' : timed ? 'Completed hold time (seconds)' : 'Working repetitions'} / same exercise variation</p>
        <ol className="space-y-2" aria-label={`${trend.name} trend`}>{points.map(point => <li key={point.date} className="grid grid-cols-[6rem_minmax(0,1fr)_4rem] items-center gap-2 text-xs">
          <span>{new Date(point.date).toLocaleDateString()}</span><span className="block h-3 bg-teal-700" style={{ width: `${value(point) / maximum * 100}%`, minWidth: 2 }} /><span className="text-right tabular-nums">{value(point).toFixed(weighted ? 1 : 0)}</span></li>)}</ol>
        {weighted && <p className="text-sm">Best working volume: {Math.max(...trend.points.map(p => p.volumeKg)).toFixed(1)} kg-reps</p>}
        {!!trend.longestHoldSeconds && <p className="text-sm">Longest hold: {trend.longestHoldSeconds} seconds</p>}
        {!!trend.mostRepsAtLoad?.length && <details><summary className="cursor-pointer text-sm">Repetition records</summary><ul className="mt-2 text-sm space-y-1">{trend.mostRepsAtLoad.map(record => <li key={record.loadKg}>{record.reps} reps{weighted ? ` at ${record.loadKg} kg` : trend.loadType === 'ASSISTANCE' ? ` with ${record.loadKg} kg assistance` : ' bodyweight'}</li>)}</ul></details>}
      </section>;
    })}
  </section>;
}
