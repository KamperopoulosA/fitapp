import { afterEach, expect, it, vi } from 'vitest';

afterEach(() => vi.unstubAllGlobals());

it('uses distinct, louder sounds for a saved hit and failed set', async () => {
  vi.resetModules();
  const frequencies: number[] = [];
  const ramp = vi.fn();
  class FakeAudioContext {
    state = 'running';
    currentTime = 0;
    destination = {};
    createGain() {
      return { gain: { setValueAtTime: vi.fn(), exponentialRampToValueAtTime: ramp }, connect: vi.fn() };
    }
    createOscillator() {
      const frequency = { value: 0 };
      return { frequency, connect: vi.fn(), start: () => frequencies.push(frequency.value), stop: vi.fn() };
    }
  }
  vi.stubGlobal('AudioContext', FakeAudioContext);
  const { playSetResultCue, playTimerPhaseCue } = await import('./timerAudio');

  expect(playTimerPhaseCue('REST')).toBe(true);
  expect(playSetResultCue('COMPLETED')).toBe(true);
  expect(playSetResultCue('FAILED')).toBe(true);
  expect(frequencies).toEqual([520, 660, 990, 520, 340]);
  expect(ramp.mock.calls.map(([gain]) => gain).filter(gain => gain > 0.001)).toEqual([0.16, 0.28, 0.28, 0.28, 0.28]);
});
