import type { TimerPhase } from '../types';

type WebkitAudioWindow = typeof window & {
  webkitAudioContext?: typeof AudioContext;
};

let audioContext: AudioContext | null = null;

function getAudioContext() {
  const AudioContextConstructor = window.AudioContext ?? (window as WebkitAudioWindow).webkitAudioContext;

  if (!AudioContextConstructor) {
    return null;
  }

  if (!audioContext) {
    audioContext = new AudioContextConstructor();
  }

  return audioContext;
}

export async function unlockTimerAudio() {
  const context = getAudioContext();

  if (!context) {
    return false;
  }

  try {
    if (context.state === 'suspended') {
      await context.resume();
    }

    const oscillator = context.createOscillator();
    const gain = context.createGain();

    gain.gain.setValueAtTime(0.0001, context.currentTime);
    oscillator.connect(gain);
    gain.connect(context.destination);
    oscillator.start();
    oscillator.stop(context.currentTime + 0.02);

    return context.state === 'running';
  } catch {
    return false;
  }
}

export function isTimerAudioUnlocked() {
  return audioContext?.state === 'running';
}

export function playTimerPhaseCue(phase: TimerPhase) {
  const context = getAudioContext();

  if (!context || context.state !== 'running') {
    return false;
  }

  try {
    const cues =
      phase === 'WORK'
        ? [
            { frequency: 880, start: 0, duration: 0.14 },
            { frequency: 1040, start: 0.18, duration: 0.14 },
          ]
        : [{ frequency: 520, start: 0, duration: 0.24 }];

    cues.forEach((cue) => {
      const oscillator = context.createOscillator();
      const gain = context.createGain();
      const startAt = context.currentTime + cue.start;
      const stopAt = startAt + cue.duration;

      oscillator.type = 'sine';
      oscillator.frequency.value = cue.frequency;
      gain.gain.setValueAtTime(0.0001, startAt);
      gain.gain.exponentialRampToValueAtTime(0.16, startAt + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.0001, stopAt);

      oscillator.connect(gain);
      gain.connect(context.destination);
      oscillator.start(startAt);
      oscillator.stop(stopAt + 0.02);
    });

    return true;
  } catch {
    return false;
  }
}
