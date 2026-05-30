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

      if (!isFinished && isSoundEnabled) {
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
  const elapsedPercent = phaseDuration > 0 ? ((phaseDuration - remainingSeconds) / phaseDuration) * 100 : 0;
  const ringStyle = {
    background: `conic-gradient(${isPaused ? '#9ca3af' : isRestPhase ? '#7ef1e2' : '#087f72'} ${elapsedPercent}%, ${
      isPaused ? 'rgba(156,163,175,0.22)' : isRestPhase ? 'rgba(255,255,255,0.18)' : '#e5e1e5'
    } ${elapsedPercent}% 100%)`,
  };
  const panelClassName = isPaused
    ? 'rounded-[1.75rem] border border-[#c9c3cb] bg-[#f0edef] p-5 text-center text-[#30323b] shadow-[0_14px_34px_rgba(18,20,30,0.05)] transition-colors duration-300 sm:p-7'
    : isRestPhase
    ? 'rounded-[1.75rem] border border-[#22324a] bg-[#121a2d] p-5 text-center text-white shadow-[0_18px_40px_rgba(10,16,30,0.2)] transition-colors duration-300 sm:p-7'
    : 'rounded-[1.75rem] border border-[#cbc6cd] bg-[#fbf7f8] p-5 text-center shadow-[0_14px_34px_rgba(18,20,30,0.06)] transition-colors duration-300 sm:p-7';
  const headingClassName = isRestPhase && !isPaused
    ? 'mx-auto mt-5 max-w-3xl text-4xl font-black leading-tight tracking-tight text-white sm:text-5xl'
    : 'mx-auto mt-5 max-w-3xl text-4xl font-black leading-tight tracking-tight text-[#141722] sm:text-5xl';
  const targetClassName = isRestPhase && !isPaused
    ? 'mt-3 text-5xl font-black uppercase leading-none text-[#8ff2e8] sm:text-6xl'
    : 'mt-3 text-5xl font-black uppercase leading-none text-[#00796d] sm:text-6xl';
  const setClassName = isRestPhase && !isPaused
    ? 'mt-2 text-sm font-black uppercase tracking-[0.18em] text-[#c9d0dd]'
    : 'mt-2 text-sm font-black uppercase tracking-[0.18em] text-[#777984]';
  const innerRingClassName = isRestPhase && !isPaused
    ? 'flex size-full items-center justify-center rounded-full bg-[#121a2d]'
    : isPaused
    ? 'flex size-full items-center justify-center rounded-full bg-[#f0edef]'
    : 'flex size-full items-center justify-center rounded-full bg-[#fbf7f8]';
  const timeClassName = isRestPhase && !isPaused
    ? 'text-7xl font-black tabular-nums tracking-tight text-white sm:text-8xl'
    : 'text-7xl font-black tabular-nums tracking-tight text-[#141722] sm:text-8xl';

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
    <section className={panelClassName}>
      <StatusPill label={isFinished ? 'All sets logged' : 'Current active set'} tone="ready" />
      <h3 className={headingClassName}>
        {currentSet.exerciseName}
      </h3>
      <p className={targetClassName}>
        {currentSet.target.value} {currentSet.target.unit}
      </p>
      <p className={setClassName}>
        Set {currentSetIndex + 1} of {totalSets}
      </p>

      <div className="py-8">
        {!isFinished && <div className="mx-auto mb-4 grid max-w-[420px] grid-cols-2 gap-3">
          <button
            className="secondary-button min-h-12"
            type="button"
            onClick={handleTogglePaused}
          >
            {isPaused ? 'Resume' : 'Pause'}
          </button>
          <button
            className="secondary-button min-h-12 disabled:cursor-not-allowed disabled:opacity-40"
            disabled={!canSkipRest}
            type="button"
            onClick={handleSkipRest}
          >
            Skip Rest
          </button>
        </div>}
        <div className="flex justify-center">
          <StatusPill label={phaseLabel} tone={phase === 'WORK' && !isPaused ? 'work' : 'ready'} />
        </div>
        <div className="mt-4 flex flex-wrap items-center justify-center gap-3">
          <button
            className="rounded-full border border-[#cbc6cd] bg-white px-4 py-2 text-xs font-black uppercase tracking-[0.12em] text-[#30323b]"
            type="button"
            onClick={handleSoundToggle}
          >
            Sound {isSoundEnabled ? 'On' : 'Off'}
          </button>
          {isSoundEnabled && !isAudioUnlocked && (
            <p className={isRestPhase && !isPaused ? 'text-xs font-bold text-[#c9d0dd]' : 'text-xs font-bold text-[#777984]'}>
              Tap any workout control to enable sound.
            </p>
          )}
        </div>
        <div className="mx-auto mt-6 flex aspect-square w-full max-w-[360px] items-center justify-center rounded-full p-4" style={ringStyle}>
          <div className={innerRingClassName}>
            <p className={timeClassName}>
              {formatTime(remainingSeconds)}
            </p>
          </div>
        </div>
        {isFinished ? (
          <p className="mt-4 rounded-xl bg-[#e8fbf8] px-4 py-3 text-sm font-bold text-[#006f64]">
            All planned sets are logged. Finish the session to generate your summary and next target.
          </p>
        ) : isWorkTimeExpired && (
          <p className="mt-4 rounded-xl bg-[#fff8ec] px-4 py-3 text-sm font-bold text-[#8a5200]">
            Work time is up. Log this set to start rest.
          </p>
        )}
      </div>
      {nextSet && (
        <div className="dark-card text-left">
          <p className="section-kicker text-[#8ff2e8]">Next up</p>
          <p className="mt-3 text-2xl font-black">
            {nextSet.exerciseName} - {nextSet.target.value} {nextSet.target.unit}
          </p>
        </div>
      )}
    </section>
  );
}
