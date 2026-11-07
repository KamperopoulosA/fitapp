import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { accountStorage } from '../../../shared/offline/accountScope';
import { Link, Navigate, useNavigate, useSearchParams } from 'react-router-dom';
import { ApiErrorCard } from '../../../shared/components/ApiErrorCard';
import { Card } from '../../../shared/components/Card';
import type { EnergyLevelDto, JointStressDto } from '../../../shared/api/dtos';
import { StatusPill } from '../../../shared/components/StatusPill';
import {
  createClientRequestId,
  NetworkError,
  queueOfflineEvent,
} from '../../../shared/offline/workoutQueue';
import {
  getOfflineSession,
  getOfflineTemplate,
  saveOfflineSession,
  savePendingCompletedSession,
} from '../../../shared/offline/offlineSessions';
import { useTemplateQuery } from '../../templates/hooks';
import { toWorkoutTemplate } from '../../templates/api/templatesApi';
import { ActiveTimerDisplay } from '../components/ActiveTimerDisplay';
import { SetLogger } from '../components/SetLogger';
import { SessionProgress } from '../components/SessionProgress';
import { QuitWorkout } from '../components/QuitWorkout';
import { buildWorkoutSuggestion } from '../components/WorkoutSuggestionCard';
import {
  useActiveSessionQuery,
  useCompleteSessionMutation,
  useLogSetMutation,
  useSessionQuery,
  useUpdateSetLogMutation,
} from '../hooks';
import { toPlannedSet, toSetLog } from '../mappers';
import type { PlannedSet, SetLog, SetStatus, TimerPhase } from '../types';
import { playSetResultCue, playTimerPhaseCue, unlockTimerAudio } from '../utils/timerAudio';
import { saveStrengthAction } from '../../strength/api';
import { commitOfflineChanges, getCachedSession } from '../../../shared/offline/offlineDb';

const SOUND_PREFERENCE_KEY = 'densityCoach.timer.soundEnabled';

function restoreSoundPreference() {
  return localStorage.getItem(SOUND_PREFERENCE_KEY) !== 'false';
}

export function ActiveSessionPage() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const sessionId = searchParams.get('sessionId');
  const sessionQuery = useSessionQuery(sessionId);
  const activeSessionQuery = useActiveSessionQuery(!sessionId);
  const offlineSession = getOfflineSession(sessionId);
  const session = sessionQuery.data ?? activeSessionQuery.data ?? offlineSession;
  const templateQuery = useTemplateQuery(session?.templateId ?? null);
  const offlineTemplate = getOfflineTemplate(session?.templateId ?? null);
  const template = templateQuery.data ?? (offlineTemplate ? toWorkoutTemplate(offlineTemplate) : undefined);
  const plannedSets = useMemo(() => session?.plannedSets.map(toPlannedSet) ?? [], [session]);
  const logs = useMemo(() => session?.setLogs.map(toSetLog) ?? [], [session]);
  const [currentSetIndex, setCurrentSetIndex] = useState(0);
  const [phase, setPhase] = useState<TimerPhase>('WORK');
  const [isPaused, setIsPaused] = useState(false);
  const [isSoundEnabled, setIsSoundEnabled] = useState(restoreSoundPreference);
  const [completedValue, setCompletedValue] = useState(String(plannedSets[0]?.target.value ?? 0));
  const [completedValueError, setCompletedValueError] = useState('');
  const [loadKg, setLoadKg] = useState<number | undefined>(plannedSets[0]?.defaultLoadKg);
  const [variationName, setVariationName] = useState(plannedSets[0]?.variationName ?? '');
  const [usedBodyweightFallback, setUsedBodyweightFallback] = useState(false);
  const [rpe, setRpe] = useState('7');
  const [rpeError, setRpeError] = useState('');
  const [jointStress, setJointStress] = useState<JointStressDto>('NONE');
  const [energy, setEnergy] = useState<EnergyLevelDto>('NORMAL');
  const [offlineLogs, setOfflineLogs] = useState(() => restoreOfflineLogs(sessionId));
  const [offlineMessage, setOfflineMessage] = useState('');
  const [completionQueued, setCompletionQueued] = useState(false);
  const actionLock = useRef(false); const [saving, setSaving] = useState(false);
  const runAction = async (action: () => Promise<void>) => {
    if (actionLock.current) return;
    actionLock.current = true; setSaving(true);
    try { await action(); } catch (error) { setCompletedValueError(error instanceof Error ? error.message : 'Nothing was saved. Retry.'); }
    finally { actionLock.current = false; setSaving(false); }
  };
  const visibleLogs = useMemo(() => mergeLogs(logs, offlineLogs), [logs, offlineLogs]);
  const currentSet = plannedSets[currentSetIndex];
  const nextSet = plannedSets[currentSetIndex + 1];
  const isLastSet = currentSetIndex >= plannedSets.length - 1;
  const isFinished = visibleLogs.length >= plannedSets.length && plannedSets.length > 0;
  const completedCount = visibleLogs.filter((log) => log.status === 'COMPLETED').length;
  const failedCount = visibleLogs.filter((log) => log.status === 'FAILED').length;
  const skippedCount = visibleLogs.filter((log) => log.status === 'SKIPPED').length;
  const currentSetLog = visibleLogs.find((log) => log.plannedSetId === currentSet?.id);
  const workoutSuggestion = currentSet ? buildWorkoutSuggestion(currentSet, plannedSets, visibleLogs) : null;
  const logSet = useLogSetMutation(session?.id ?? '');
  const updateSetLog = useUpdateSetLogMutation(session?.id ?? '');
  const completeSession = useCompleteSessionMutation(session?.id ?? '');

  useEffect(() => {
    if (currentSet) {
      setCompletedValue(String(currentSetLog?.completedValue ?? currentSet.target.value));
      setCompletedValueError('');
      setLoadKg(currentSetLog?.loadKg ?? currentSet.defaultLoadKg);
      setVariationName(currentSetLog?.variationName ?? currentSet.variationName);
      setUsedBodyweightFallback(currentSetLog?.usedBodyweightFallback ?? false);
    }
  }, [currentSet, currentSetLog]);

  useEffect(() => {
    setIsPaused(false);
  }, [currentSet?.id, phase]);

  useEffect(() => {
    setOfflineLogs(restoreOfflineLogs(session?.id ?? sessionId));
  }, [session?.id, sessionId]);

  const moveToNextSet = useCallback(() => {
    if (currentSetIndex >= plannedSets.length - 1) {
      return;
    }

    const nextSet = plannedSets[currentSetIndex + 1];
    setCurrentSetIndex((index) => index + 1);
    setCompletedValue(String(nextSet.target.value));
    setCompletedValueError('');
    setLoadKg(nextSet.defaultLoadKg);
    setVariationName(nextSet.variationName);
    setUsedBodyweightFallback(false);
    setPhase('WORK');
    setIsPaused(false);
  }, [currentSetIndex, plannedSets]);

  if (session?.status === 'COMPLETED') {
    return <Navigate replace to={`/sessions/summary?sessionId=${session.id}`} />;
  }

  if (session && session.status !== 'ACTIVE') {
    return <ApiErrorCard title="Session closed" message="This workout can no longer be resumed." actionHref="/today" actionLabel="Back to Today" />;
  }

  if (!offlineSession && (sessionQuery.isLoading || activeSessionQuery.isLoading || templateQuery.isLoading)) {
    return (
      <Card title="Loading active session" action={<StatusPill label="Loading" tone="muted" />}>
        <p className="text-sm text-[var(--muted)]">Restoring the planned sets and timer.</p>
      </Card>
    );
  }

  if (!offlineSession && (sessionQuery.isError || activeSessionQuery.isError || templateQuery.isError)) {
    return (
      <ApiErrorCard
        title="Session unavailable"
        message="Choose a template before starting a session."
        actionHref="/templates"
        actionLabel="Back to Templates"
      />
    );
  }

  if (!session || !template || !currentSet) {
    return (
      <Card title="No planned sets" action={<StatusPill label="Empty" tone="muted" />}>
        <p className="text-sm text-[var(--muted)]">This template has no planned sets.</p>
        <Link
          to="/templates"
          className="mt-5 inline-flex rounded-md bg-slate-950 px-4 py-2 text-sm font-semibold text-white hover:bg-slate-800"
        >
          Back to Templates
        </Link>
      </Card>
    );
  }

  const saveSet = async (status: SetStatus) => {
    const parsedCompletedValue = parseIntegerInput(completedValue);

    if (parsedCompletedValue === undefined || parsedCompletedValue < 0) {
      setCompletedValueError(`Enter completed ${currentSet.target.unit} as 0 or more.`);
      return;
    }

    setCompletedValueError('');

    const normalizedStatus =
      status === 'COMPLETED' && parsedCompletedValue < currentSet.target.value ? 'FAILED' : status;
    const audioReady = isSoundEnabled ? unlockTimerAudio() : undefined;
    const onSetSaved = () => {
      setPhase(isLastSet ? 'WORK' : 'REST');
      setIsPaused(false);
      void audioReady?.then(ready => {
        if (!ready) return;
        if (normalizedStatus !== 'SKIPPED') playSetResultCue(normalizedStatus);
        else if (!isLastSet) playTimerPhaseCue('REST');
      });
    };
    const completedReps = parsedCompletedValue;
    const clientRequestId = createClientRequestId(currentSetLog?.id ? 'offline-update-set' : 'offline-log-set');

    const body = {
      blockId: currentSet.blockId,
      setNumber: currentSet.exerciseSetNumber,
      completedReps,
      status: normalizedStatus,
      loadKg,
      variationName,
      usedBodyweightFallback,
      clientRequestId,
    };

    if (isLocalSession(session.id)) {
      setOfflineLogs(await queueOfflineSet(session.id, body, currentSet, completedReps, normalizedStatus, loadKg, variationName, usedBodyweightFallback));
      setOfflineMessage('Set saved on device. It will sync when your connection returns.');
      onSetSaved();
      return;
    }

    try {
      if (currentSetLog?.id) {
        await updateSetLog.mutateAsync({
          setLogId: currentSetLog.id,
          completedReps,
          status: normalizedStatus,
          loadKg,
          variationName,
          usedBodyweightFallback,
          clientRequestId,
        });
        onSetSaved();
        return;
      }

      await logSet.mutateAsync(body);
      onSetSaved();
    } catch (error) {
      if (!(error instanceof NetworkError) || !session?.id) {
        throw error;
      }

      setOfflineLogs(await queueOfflineSet(
        session.id,
        body,
        currentSet,
        completedReps,
        normalizedStatus,
        loadKg,
        variationName,
        usedBodyweightFallback,
        currentSetLog?.id ? 'PATCH' : 'POST',
        currentSetLog?.id ? `/api/v1/sessions/${session.id}/sets/${currentSetLog.id}` : undefined,
      ));
      setOfflineMessage('Set saved on device. It will sync when your connection returns.');
      onSetSaved();
    }
  };

  const finishSession = async () => {
    const parsedRpe = parseIntegerInput(rpe);

    if (parsedRpe === undefined || parsedRpe < 1 || parsedRpe > 10) {
      setRpeError('Enter RPE from 1 to 10.');
      return;
    }

    setRpeError('');

    const body = { rpe: parsedRpe, jointStress, energy, clientRequestId: createClientRequestId('offline-complete-session') };

    if (isLocalSession(session.id)) {
      await saveStrengthAction({ ...session, status: 'COMPLETED', completedAt: new Date().toISOString(), setLogs: visibleLogs.map(toSetLogDto) }, 'COMPLETE_SESSION', body);
      setOfflineMessage('Finish saved on device. Summary will be available after sync.');
      navigate(`/sessions/summary?sessionId=${session.id}`);
      return;
    }

    try {
      const summary = await completeSession.mutateAsync(body);
      const completed = { ...session, status: 'COMPLETED' as const, setLogs: summary.setResults };
      await queryClient.cancelQueries({ queryKey: ['sessions', session.id], exact: true });
      queryClient.setQueryData(['sessions', session.id], completed);
      try { await commitOfflineChanges([{ store: 'sessions', id: session.id, value: completed }]); }
      catch { /* The official workout is already saved. */ }
      try { saveOfflineSession(completed); } catch { /* The official workout is already saved. */ }
      void queryClient.invalidateQueries({ queryKey: ['local-active-sessions'] });
      setCompletionQueued(false);
      navigate(`/sessions/summary?sessionId=${summary.sessionId ?? session.id}`);
    } catch (error) {
      if (!(error instanceof NetworkError)) {
        throw error;
      }
      await saveStrengthAction({ ...session, status: 'COMPLETED', completedAt: new Date().toISOString(), setLogs: visibleLogs.map(toSetLogDto) }, 'COMPLETE_SESSION', body);
      savePendingCompletedSession(session, visibleLogs.map(toSetLogDto));
      setCompletionQueued(true);
      setOfflineMessage('Finish saved on device. You can view a pending summary now; the official target will replace it after sync.');
      navigate(`/sessions/summary?sessionId=${session.id}`);
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="section-kicker">Active session</p>
          <h2 className="mt-2 text-3xl font-black text-[var(--text)]">{template.name}</h2>
          <p className="mt-2 text-sm font-semibold leading-6 text-[var(--muted)]">{template.focus}</p>
        </div>
        <div className="flex items-center gap-1">
          <StatusPill label={phase} tone={phase === 'WORK' ? 'work' : 'ready'} />
          <QuitWorkout session={session} disabled={saving || completeSession.isPending} onOpen={() => setIsPaused(true)} />
        </div>
      </div>

      <ActiveTimerDisplay
        currentSet={currentSet}
        nextSet={nextSet}
        currentSetIndex={currentSetIndex}
        totalSets={plannedSets.length}
        phase={phase}
        workSeconds={template.timing.workSeconds}
        restSeconds={template.timing.restSeconds}
        isFinished={isFinished}
        isPaused={isPaused}
        isSoundEnabled={isSoundEnabled}
        onSoundEnabledChange={setIsSoundEnabled}
        onTogglePaused={() => setIsPaused((paused) => !paused)}
        onSkipRest={moveToNextSet}
        onRestComplete={moveToNextSet}
      />

      <fieldset disabled={saving}><SetLogger
        currentSet={currentSet}
        intervalType={template.intervalType}
        completedValue={completedValue}
        completedValueError={completedValueError}
        suggestion={workoutSuggestion}
        loadKg={loadKg}
        variationName={variationName}
        usedBodyweightFallback={usedBodyweightFallback}
        onCompletedValueChange={setCompletedValue}
        onLoadKgChange={setLoadKg}
        onVariationNameChange={setVariationName}
        onUsedBodyweightFallbackChange={setUsedBodyweightFallback}
        onSaveSet={status => void runAction(() => saveSet(status))}
      /></fieldset>

      {offlineMessage && (
        <p className="rounded-lg bg-[var(--work-bg)] px-4 py-3 text-sm font-bold text-[var(--work-text)]">
          {offlineMessage}
        </p>
      )}
      {completionQueued && (
        <Link className="secondary-button w-full" to="/today">
          Return to Today
        </Link>
      )}

      {(logSet.isError || updateSetLog.isError || completeSession.isError) && !offlineMessage && (
        <p className="rounded-lg bg-rose-50 px-4 py-3 text-sm font-bold text-rose-700">
          {logSet.error?.message ?? updateSetLog.error?.message ?? completeSession.error?.message}
        </p>
      )}

      <SessionProgress
        loggedCount={visibleLogs.length}
        totalSets={plannedSets.length}
        completedCount={completedCount}
        failedCount={failedCount}
        skippedCount={skippedCount}
      />

      <Card title="Finish inputs" action={<StatusPill label={isFinished ? 'Ready' : 'Progression'} tone={isFinished ? 'ready' : 'review'} />}>
        {isFinished && (
          <p className="mb-4 rounded-lg bg-[var(--positive-bg)] px-4 py-3 text-sm font-bold text-[var(--accent)]">
            All planned sets are logged. Finish now to save the session summary and generate the next target.
          </p>
        )}
        <label className="block text-sm font-semibold text-[var(--muted)]" htmlFor="session-rpe">
          RPE (how hard it felt, 1 easy to 10 maximum effort)
        </label>
        <input
          id="session-rpe"
          className="mt-2 w-full rounded-md border border-[var(--border)] px-3 py-2 text-lg font-bold"
          inputMode="numeric"
          pattern="[0-9]*"
          type="text"
          value={rpe}
          onChange={(event) => setRpe(event.target.value)}
        />
        {rpeError && <p className="mt-2 text-sm font-bold text-rose-700">{rpeError}</p>}
        <div className="mt-4">
          <p className="text-sm font-semibold text-[var(--muted)]">Joint stress</p>
          <div className="mt-2 grid grid-cols-3 gap-2">
            {(['NONE', 'MILD', 'HIGH'] as const).map((value) => (
              <button
                key={value}
                className={`rounded-md px-3 py-2 text-sm font-bold ring-1 ${
                  jointStress === value
                    ? 'bg-slate-950 text-white ring-slate-950'
                    : 'bg-[var(--surface)] text-[var(--muted)] ring-slate-300'
                }`}
                type="button"
                onClick={() => setJointStress(value)}
              >
                {value}
              </button>
            ))}
          </div>
        </div>
        <div className="mt-4">
          <p className="text-sm font-semibold text-[var(--muted)]">Energy</p>
          <div className="mt-2 grid grid-cols-3 gap-2">
            {(['LOW', 'NORMAL', 'HIGH'] as const).map((value) => (
              <button
                key={value}
                className={`rounded-md px-3 py-2 text-sm font-bold ring-1 ${
                  energy === value
                    ? 'bg-slate-950 text-white ring-slate-950'
                    : 'bg-[var(--surface)] text-[var(--muted)] ring-slate-300'
                }`}
                type="button"
                onClick={() => setEnergy(value)}
              >
                {value}
              </button>
            ))}
          </div>
        </div>
      </Card>

      <button
        className={isFinished ? 'primary-button w-full' : 'secondary-button w-full'}
        type="button"
        onClick={() => void runAction(finishSession)}
        disabled={saving || completeSession.isPending || completionQueued}
      >
        {completionQueued ? 'Finish queued' : completeSession.isPending ? 'Finishing...' : 'Finish Session'}
      </button>
    </div>
  );
}

export function queueOfflineSessionCompletion(
  sessionId: string,
  body: { rpe: number; jointStress: JointStressDto; energy: EnergyLevelDto; clientRequestId: string },
) {
  queueOfflineEvent({
    id: body.clientRequestId,
    method: 'POST',
    path: `/api/v1/sessions/${sessionId}/complete`,
    body,
  });
}

async function queueOfflineSet(
  sessionId: string,
  body: {
    blockId: string;
    setNumber: number;
    completedReps: number;
    status: SetStatus;
    loadKg?: number;
    variationName?: string;
    usedBodyweightFallback: boolean;
    clientRequestId: string;
  },
  currentSet: PlannedSet,
  completedReps: number,
  normalizedStatus: SetStatus,
  loadKg: number | undefined,
  variationName: string,
  usedBodyweightFallback: boolean,
  _method: 'POST' | 'PATCH' = 'POST',
  _path = `/api/v1/sessions/${sessionId}/sets`,
): Promise<SetLog[]> {
  const offlineLog = {
    id: body.clientRequestId,
    plannedSetId: currentSet.id,
    blockId: currentSet.blockId,
    exerciseName: currentSet.exerciseName,
    setNumber: currentSet.exerciseSetNumber,
    plannedValue: currentSet.target.value,
    plannedUnit: currentSet.target.unit,
    completedValue: completedReps,
    status: normalizedStatus,
    loadKg,
    variationName,
    usedBodyweightFallback,
  };
  const dto = {
    ...offlineLog,
    completedReps,
    plannedUnit: currentSet.target.unit === 'seconds' ? 'SECONDS' as const : 'REPS' as const,
    loggedAt: new Date().toISOString(),
  };
  const snapshot = await getCachedSession(sessionId) ?? getOfflineSession(sessionId);
  if (!snapshot) throw new Error('Workout snapshot is unavailable. Nothing was saved. Retry.');
  await saveStrengthAction({ ...snapshot, setLogs: [...snapshot.setLogs.filter(l => l.blockId !== dto.blockId || l.setNumber !== dto.setNumber), dto] }, 'LOG_SET', body);
  const nextLogs = mergeLogs(restoreOfflineLogs(sessionId), [offlineLog]);
  persistOfflineLogs(sessionId, nextLogs);
  window.dispatchEvent(new Event('density-offline-queue-changed'));
  return nextLogs;
}

function isLocalSession(sessionId: string) {
  return sessionId.startsWith('local-');
}

function restoreOfflineLogs(sessionId: string | null): SetLog[] {
  if (!sessionId) {
    return [];
  }

  try {
    return JSON.parse(accountStorage.getItem(offlineLogsKey(sessionId)) ?? '[]') as SetLog[];
  } catch {
    return [];
  }
}

function persistOfflineLogs(sessionId: string, logs: SetLog[]) {
  accountStorage.setItem(offlineLogsKey(sessionId), JSON.stringify(logs));
}

function offlineLogsKey(sessionId: string) {
  return `densityCoach.activeSession.${sessionId}.offlineLogs`;
}

function mergeLogs(primaryLogs: SetLog[], secondaryLogs: SetLog[]) {
  const merged = new Map<string, SetLog>();
  for (const log of [...primaryLogs, ...secondaryLogs]) {
    merged.set(`${log.blockId}:${log.setNumber}`, log);
  }
  return [...merged.values()];
}

function toSetLogDto(log: SetLog) {
  return {
    id: log.id ?? createClientRequestId('offline-set-log'),
    plannedSetId: log.plannedSetId,
    blockId: log.blockId,
    exerciseName: log.exerciseName,
    setNumber: log.setNumber,
    plannedValue: log.plannedValue,
    plannedUnit: log.plannedUnit === 'seconds' ? 'SECONDS' as const : 'REPS' as const,
    completedReps: log.completedValue,
    status: log.status,
    loadKg: log.loadKg,
    variationName: log.variationName,
    usedBodyweightFallback: log.usedBodyweightFallback,
    loggedAt: new Date().toISOString(),
  };
}

function parseIntegerInput(value: string) {
  const trimmed = value.trim();

  if (!/^\d+$/.test(trimmed)) {
    return undefined;
  }

  return Number(trimmed);
}
