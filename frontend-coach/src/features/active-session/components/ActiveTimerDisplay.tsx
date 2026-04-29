import { useEffect, useState } from 'react';
import { StatusPill } from '../../../shared/components/StatusPill';
import type { PlannedSet, TimerPhase } from '../types';

type ActiveTimerDisplayProps = {
  currentSet: PlannedSet;
  currentSetIndex: number;
  totalSets: number;
  phase: TimerPhase;
  workSeconds: number;
  restSeconds: number;
  isFinished: boolean;
  onRestComplete: () => void;
};

function formatTime(totalSeconds: number) {
  const minutes = Math.floor(totalSeconds / 60)
    .toString()
    .padStart(2, '0');
  const seconds = (totalSeconds % 60).toString().padStart(2, '0');

  return `${minutes}:${seconds}`;
}

export function ActiveTimerDisplay({
  currentSet,
  currentSetIndex,
  totalSets,
  phase,
  workSeconds,
  restSeconds,
  isFinished,
  onRestComplete,
}: ActiveTimerDisplayProps) {
  const [remainingSeconds, setRemainingSeconds] = useState(phase === 'WORK' ? workSeconds : restSeconds);
  const isWorkTimeExpired = phase === 'WORK' && remainingSeconds === 0;

  useEffect(() => {
    setRemainingSeconds(phase === 'WORK' ? workSeconds : restSeconds);
  }, [currentSet.id, phase, restSeconds, workSeconds]);

  useEffect(() => {
    if (isFinished || remainingSeconds <= 0) {
      return;
    }

    const intervalId = window.setInterval(() => {
      setRemainingSeconds((seconds) => Math.max(seconds - 1, 0));
    }, 1000);

    return () => window.clearInterval(intervalId);
  }, [isFinished, remainingSeconds]);

  useEffect(() => {
    if (phase === 'REST' && remainingSeconds === 0) {
      onRestComplete();
    }
  }, [onRestComplete, phase, remainingSeconds]);

  return (
    <section className="rounded-lg border border-slate-200 bg-slate-950 p-5 text-white shadow-soft">
      <div className="flex items-center justify-between gap-3">
        <div>
          <p className="text-sm text-slate-300">Current block</p>
          <h3 className="mt-1 text-2xl font-bold">{currentSet.exerciseName}</h3>
        </div>
        <div className="text-right">
          <p className="text-sm text-slate-300">Set</p>
          <p className="text-xl font-bold">
            {currentSetIndex + 1}/{totalSets}
          </p>
        </div>
      </div>
      <div className="py-8 text-center">
        <div className="flex justify-center">
          <StatusPill label={phase} tone={phase === 'WORK' ? 'work' : 'ready'} />
        </div>
        <p className="mt-2 text-7xl font-black tabular-nums sm:text-8xl">{formatTime(remainingSeconds)}</p>
        <p className="mt-3 text-lg font-semibold">
          Target: {currentSet.target.value} {currentSet.target.unit}
        </p>
        {isWorkTimeExpired && (
          <p className="mt-3 rounded-md bg-white/10 px-3 py-2 text-sm font-semibold text-slate-100">
            Work time is up. Log this set to start rest.
          </p>
        )}
      </div>
    </section>
  );
}
