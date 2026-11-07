import { Link } from 'react-router-dom';
import { useCoachInsightQuery } from '../hooks';
import { coachStatusLabel } from '../coachStatusCopy';
export function CoachInsightPage() {
  const query = useCoachInsightQuery(); const insight = query.data;
  return <div className="space-y-5"><div><p className="section-kicker">Coach</p><h1 className="page-title">Your next step</h1></div>
    {query.isPending ? <p role="status">Loading coach insight...</p> : query.isError ? <p role="status" className="warning-notice">Your saved workout and target are available in Progress. Coach insight will refresh after connection returns.</p>
      : insight && <><p className="text-sm text-[var(--muted)]">{coachStatusLabel(insight.aiStatus)}</p><h2 className="text-xl font-bold">{insight.headline}</h2><p>{insight.summary}</p>
        <section className="border-y border-[var(--border)] py-5 space-y-2"><h3 className="font-semibold">Next target</h3><p className="text-xl font-bold">{insight.nextTargetText}</p>
          {insight.sessionId && <Link className="primary-button mt-3" to={`/sessions/summary?sessionId=${insight.sessionId}`}>Review and use target</Link>}</section>
        <section className="space-y-3"><h3 className="font-semibold">Coaching cues</h3><ul className="space-y-2">{insight.coachingCues.map(c => <li key={c}>{c}</li>)}</ul></section>
        {!!insight.riskFlags.length && <section className="warning-notice"><h3 className="font-semibold">Training flags</h3><ul>{insight.riskFlags.map(f => <li key={f}>{f}</li>)}</ul></section>}</>}
    <Link className="secondary-button" to="/profile">Training preferences</Link>
  </div>;
}
