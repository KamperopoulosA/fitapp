import { useEffect, useRef, useState } from 'react';
import { StatusPill } from '../../../shared/components/StatusPill';
import type { PlannedSet, TimerPhase } from '../types';
import { isTimerAudioUnlocked, playTimerPhaseCue, unlockTimerAudio } from '../utils/timerAudio';

type ActiveTimerDisplayProps = {
  currentSet: PlannedSet;
  nextSet?: PlannedSet;
  currentSetIndex: number;
  totalSets: number;
  phase: TimerPhase;
  workSeconds: number;
  restSeconds: number;
  isFinished: boolean;
  isPaused: boolean;
  isSoundEnabled: boolean;
  onSoundEnabledChange: (isEnabled: boolean) => void;
  onTogglePaused: () => void;
  onSkipRest: () => void;
  onRestComplete: () => void;
};

const SOUND_PREFERENCE_KEY = 'densityCoach.timer.soundEnabled';

function formatTime(totalSeconds: number) {
  const minutes = Math.floor(totalSeconds / 60)
    .toString()
    .padStart(2, '0');
  const seconds = (totalSeconds % 60).toString().padStart(2, '0');

  return `${minutes}:${seconds}`;
}

export function ActiveTimerDisplay({
  currentSet,
  nextSet,
  currentSetIndex,
  totalSets,
  phase,
  workSeconds,
  restSeconds,
  isFinished,
  isPaused,
  isSoundEnabled,
  onSoundEnabledChange,
  onTogglePaused,
  onSkipRest,
  onRestComplete,
}: ActiveTimerDisplayProps) {
  const [remainingSeconds, setRemainingSeconds] = useState(phase === 'WORK' ? workSeconds : restSeconds);
  const [isAudioUnlocked, setIsAudioUnlocked] = useState(isTimerAudioUnlocked());
  const previousPhaseRef = useRef<TimerPhase>(phase);
  const isWorkTimeExpired = phase === 'WORK' && remainingSeconds === 0;
  const isRestPhase = phase === 'REST';
  const canSkipRest = isRestPhase && Boolean(nextSet);
  const phaseLabel = isFinished ? 'READY TO FINISH' : isPaused ? 'PAUSED' : isRestPhase ? 'RESTING' : 'WORK';

  useEffect(() => {
    setRemainingSeconds(phase === 'WORK' ? workSeconds : restSeconds);
  }, [currentSet.id, phase, restSeconds, workSeconds]);

  useEffect(() => {
    if (previousPhaseRef.current !== phase) {
      previousPhaseRef.current = phase;

      if (phase === 'WORK' && !isFinished && isSoundEnabled) {
        const didPlay = playTimerPhaseCue(phase);
        setIsAudioUnlocked(isTimerAudioUnlocked() || didPlay);
      }
    }
  }, [isFinished, isSoundEnabled, phase]);

  useEffect(() => {
    if (isFinished || isPaused || remainingSeconds <= 0) {
      return;
    }

    const intervalId = window.setInterval(() => {
      setRemainingSeconds((seconds) => Math.max(seconds - 1, 0));
    }, 1000);

    return () => window.clearInterval(intervalId);
  }, [isFinished, isPaused, remainingSeconds]);

  useEffect(() => {
    if (phase === 'REST' && remainingSeconds === 0) {
      onRestComplete();
    }
  }, [onRestComplete, phase, remainingSeconds]);

  const phaseDuration = phase === 'WORK' ? workSeconds : restSeconds;
  const elapsedSeconds = Math.max(0, phaseDuration - remainingSeconds);

  async function handleTogglePaused() {
    if (isSoundEnabled) {
      setIsAudioUnlocked(await unlockTimerAudio());
    }

    onTogglePaused();
  }

  async function handleSkipRest() {
    if (!canSkipRest) {
      return;
    }

    if (isSoundEnabled) {
      setIsAudioUnlocked(await unlockTimerAudio());
    }

    onSkipRest();
  }

  async function handleSoundToggle() {
    const nextIsEnabled = !isSoundEnabled;
    onSoundEnabledChange(nextIsEnabled);
    localStorage.setItem(SOUND_PREFERENCE_KEY, String(nextIsEnabled));

    if (nextIsEnabled) {
      setIsAudioUnlocked(await unlockTimerAudio());
    }
  }

  return (
    <section className="timer-panel space-y-3" data-phase={isFinished || isPaused ? undefined : isRestPhase ? 'rest' : 'work'}>
      <div className="flex flex-wrap items-center justify-between gap-2 text-sm">
        <p>Set {currentSetIndex + 1} of {totalSets}</p>
        <StatusPill label={phaseLabel} tone={isFinished ? 'ready' : isRestPhase ? 'review' : 'work'} />
      </div>
      {!isFinished ? <>
        <h3 className="text-xl font-bold">{currentSet.exerciseName}</h3>
        <p className="font-semibold">{currentSet.target.value} {currentSet.target.unit}</p>
        <p className="timer-clock" role="timer" aria-label="Time remaining">{formatTime(remainingSeconds)}</p>
        <progress className="timer-track" aria-label="Interval elapsed" value={elapsedSeconds} max={Math.max(1, phaseDuration)} />
        <div className="timer-actions">
          <button className="secondary-button" type="button" onClick={handleTogglePaused}>{isPaused ? 'Resume' : 'Pause'}</button>
          <button className="secondary-button" type="button" disabled={!canSkipRest} onClick={handleSkipRest}>Skip Rest</button>
          <button className="secondary-button" type="button" aria-pressed={isSoundEnabled} onClick={handleSoundToggle}>
            Sound {isSoundEnabled ? 'On' : 'Off'}
          </button>
        </div>
        {isSoundEnabled && !isAudioUnlocked && <p className="text-sm">Tap any workout control to enable sound.</p>}
        {isWorkTimeExpired && <p className="warning-notice text-sm">Work time is up. Log this set to continue.</p>}
        {nextSet && <p className="text-sm">Next: {nextSet.exerciseName} · {nextSet.target.value} {nextSet.target.unit}</p>}
      </> : <p className="notice notice-success text-left" role="status">All planned sets are logged. Finish the session to see your results.</p>}
    </section>
  );
}
