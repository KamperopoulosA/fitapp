import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { Card } from '../../../shared/components/Card';
import { StatusPill } from '../../../shared/components/StatusPill';
import { mockTemplates } from '../../templates/api/mockTemplates';
import { ActiveTimerDisplay } from '../components/ActiveTimerDisplay';
import { SetLogger } from '../components/SetLogger';
import { SessionProgress } from '../components/SessionProgress';
import type { SetLog, SetStatus, TimerPhase } from '../types';
import { buildPlannedSets, createSessionSummary, createSetLog } from '../utils/sessionPlan';

export function ActiveSessionPage() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const templateId = searchParams.get('templateId');
  const template = useMemo(() => mockTemplates.find((item) => item.id === templateId), [templateId]);
  const plannedSets = useMemo(() => (template ? buildPlannedSets(template) : []), [template]);
  const [currentSetIndex, setCurrentSetIndex] = useState(0);
  const [phase, setPhase] = useState<TimerPhase>('WORK');
  const [remainingSeconds, setRemainingSeconds] = useState(template?.timing.workSeconds ?? 0);
  const [completedValue, setCompletedValue] = useState(plannedSets[0]?.target.value ?? 0);
  const [logs, setLogs] = useState<SetLog[]>([]);
  const currentSet = plannedSets[currentSetIndex];
  const isFinished = logs.length >= plannedSets.length && plannedSets.length > 0;
  const completedCount = logs.filter((log) => log.status === 'completed').length;
  const failedCount = logs.filter((log) => log.status === 'failed').length;
  const skippedCount = logs.filter((log) => log.status === 'skipped').length;
  const latestLog = logs.at(-1);
  const isEditingLoggedSet = phase === 'REST' && latestLog?.plannedSetId === currentSet?.id;
  const isWorkTimeExpired = phase === 'WORK' && remainingSeconds === 0;

  useEffect(() => {
    if (!template || !currentSet || isFinished) {
      return;
    }

    setRemainingSeconds(phase === 'WORK' ? template.timing.workSeconds : template.timing.restSeconds);
  }, [currentSetIndex, isFinished, phase, template, currentSet]);

  useEffect(() => {
    if (!template || isFinished || remainingSeconds <= 0) {
      return;
    }

    const intervalId = window.setInterval(() => {
      setRemainingSeconds((seconds) => Math.max(seconds - 1, 0));
    }, 1000);

    return () => window.clearInterval(intervalId);
  }, [isFinished, remainingSeconds, template]);

  useEffect(() => {
    if (phase === 'REST' && remainingSeconds === 0 && currentSetIndex < plannedSets.length - 1) {
      const nextSet = plannedSets[currentSetIndex + 1];
      setCurrentSetIndex((index) => index + 1);
      setCompletedValue(nextSet.target.value);
      setPhase('WORK');
    }
  }, [currentSetIndex, phase, plannedSets, remainingSeconds]);

  if (!template) {
    return (
      <Card title="Template not found" action={<StatusPill label="Error" tone="work" />}>
        <p className="text-sm text-slate-600">Choose a template before starting a session.</p>
        <Link
          to="/templates"
          className="mt-5 inline-flex rounded-md bg-slate-950 px-4 py-2 text-sm font-semibold text-white hover:bg-slate-800"
        >
          Back to Templates
        </Link>
      </Card>
    );
  }

  if (!currentSet) {
    return (
      <Card title="No planned sets" action={<StatusPill label="Empty" tone="muted" />}>
        <p className="text-sm text-slate-600">This template has no planned sets.</p>
        <Link
          to="/templates"
          className="mt-5 inline-flex rounded-md bg-slate-950 px-4 py-2 text-sm font-semibold text-white hover:bg-slate-800"
        >
          Back to Templates
        </Link>
      </Card>
    );
  }

  const saveSet = (status: SetStatus) => {
    const normalizedStatus =
      status === 'completed' && completedValue < currentSet.target.value ? 'failed' : status;
    const nextLog = createSetLog(currentSet, Math.max(completedValue, 0), normalizedStatus);

    if (isEditingLoggedSet) {
      setLogs((currentLogs) =>
        currentLogs.map((log) => (log.plannedSetId === currentSet.id ? nextLog : log)),
      );
      return;
    }

    const nextLogs = [...logs, nextLog];
    setLogs(nextLogs);

    if (currentSetIndex >= plannedSets.length - 1) {
      const summary = createSessionSummary(template, plannedSets, nextLogs);
      navigate('/sessions/summary', { state: { summary } });
      return;
    }

    setPhase('REST');
  };

  const finishSession = () => {
    const summary = createSessionSummary(template, plannedSets, logs);
    navigate('/sessions/summary', { state: { summary } });
  };

  return (
    <div className="space-y-4">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-sm font-semibold uppercase tracking-[0.16em] text-teal-700">Active session</p>
          <h2 className="mt-1 text-2xl font-bold text-slate-950">{template.name}</h2>
          <p className="mt-1 text-sm text-slate-600">{template.focus}</p>
        </div>
        <StatusPill label={phase} tone={phase === 'WORK' ? 'work' : 'ready'} />
      </div>

      <ActiveTimerDisplay
        currentSet={currentSet}
        currentSetIndex={currentSetIndex}
        totalSets={plannedSets.length}
        phase={phase}
        remainingSeconds={remainingSeconds}
        isWorkTimeExpired={isWorkTimeExpired}
      />

      <SetLogger
        currentSet={currentSet}
        intervalType={template.intervalType}
        completedValue={completedValue}
        onCompletedValueChange={setCompletedValue}
        onSaveSet={saveSet}
      />

      <SessionProgress
        loggedCount={logs.length}
        totalSets={plannedSets.length}
        completedCount={completedCount}
        failedCount={failedCount}
        skippedCount={skippedCount}
      />

      <button
        className="w-full rounded-md border border-slate-300 bg-white px-4 py-3 text-sm font-bold text-slate-800 hover:bg-slate-50"
        type="button"
        onClick={finishSession}
      >
        Finish Session
      </button>
    </div>
  );
}
