import { describe, expect, it } from 'vitest';
import { HappeningTimer } from '../src/audio/happening';
import {
  frequencyOf,
  pick,
  pickOther,
  shiftByCents,
  toUnit,
  volumeToGain,
} from '../src/audio/noteMath';
import { WebAudio } from '../src/audio/webAudio';

/** Predictable "random" numbers, so a failing test fails the same way every time. */
function fakeRandom(seed = 1): () => number {
  let state = seed;
  return () => {
    state = (state * 16807) % 2147483647;
    return state / 2147483647;
  };
}

describe('notes', () => {
  it('knows the pitch of well-known notes', () => {
    expect(frequencyOf('A4')).toBe(440);
    expect(frequencyOf('C4')).toBeCloseTo(261.63, 2);
    expect(frequencyOf('D2')).toBeCloseTo(73.42, 2);
    expect(frequencyOf('F#5')).toBeCloseTo(739.99, 2);
  });

  it('treats a flat as one key below its letter', () => {
    expect(frequencyOf('Bb3')).toBeCloseTo(frequencyOf('A#3'), 8);
    expect(frequencyOf('Eb4')).toBeCloseTo(frequencyOf('D#4'), 8);
  });

  it('doubles the pitch after 1200 cents', () => {
    expect(shiftByCents(220, 1200)).toBeCloseTo(440, 8);
    expect(shiftByCents(440, 0)).toBe(440);
  });
});

describe('levels', () => {
  it('keeps every level between 0 and 1, even a broken one', () => {
    expect([-1, 0, 0.4, 1, 7, Infinity, NaN].map(toUnit)).toEqual([0, 0, 0.4, 1, 1, 1, 0]);
  });

  it('is truly silent at volume 0 and never louder than 1', () => {
    expect(volumeToGain(0)).toBe(0);
    expect(volumeToGain(0.5)).toBe(0.25);
    expect(volumeToGain(3)).toBe(1);
  });
});

describe('choosing', () => {
  it('stays inside the list, even for the largest random number', () => {
    expect(pick(['a', 'b', 'c'], () => 0)).toBe('a');
    expect(pick(['a', 'b', 'c'], () => 0.999999)).toBe('c');
    expect(pick(['a', 'b', 'c'], () => 1)).toBe('c');
  });

  it('never picks the same thing twice in a row', () => {
    const random = fakeRandom();
    let last: string | null = null;
    for (let i = 0; i < 500; i++) {
      const next: string = pickOther(['a', 'b', 'c'], last, random);
      expect(next).not.toBe(last);
      last = next;
    }
  });

  it('still works when there is only one thing to pick', () => {
    expect(pickOther(['a'], 'a')).toBe('a');
  });
});

describe('HappeningTimer', () => {
  /** Runs a timer over an audio clock and returns when things happened. */
  function run(
    clock: readonly number[],
    every: readonly [number, number],
    first: number,
  ): number[] {
    const times: number[] = [];
    const timer = new HappeningTimer({ every, first, play: (at) => times.push(at) }, clock[0]);
    for (const now of clock) timer.tick(now);
    return times;
  }
  const clock = Array.from({ length: 1000 }, (_, i) => i * 0.2);

  it('keeps every wait between the shortest and the longest', () => {
    const times = run(clock, [2, 5], 1);
    expect(times[0]).toBe(1);
    expect(times.length).toBeGreaterThan(200 / 5 - 2);
    for (let i = 1; i < times.length; i++) {
      expect(times[i] - times[i - 1]).toBeGreaterThanOrEqual(2);
      // The clock only ticks every 0.2 seconds, so it may be that much late.
      expect(times[i] - times[i - 1]).toBeLessThanOrEqual(5.2);
    }
  });

  it('plans nothing new while the audio clock stands still', () => {
    const times = run([0, ...Array<number>(500).fill(0)], [2, 5], 0);
    expect(times).toEqual([0]);
  });

  it('does not catch up with a burst after the clock has jumped ahead', () => {
    const times = run([0, 600, 600.2, 600.4], [2, 5], 0);
    expect(times.length).toBeLessThanOrEqual(3);
  });
});

describe('WebAudio without any sound system', () => {
  // The tests run outside a browser, so there really is no AudioContext here.
  it('stays silent and never disturbs the game', () => {
    const audio = new WebAudio();
    expect(() => {
      audio.setAmbience('title');
      audio.unlock();
      audio.unlock();
      audio.setVolume(0.5);
      audio.setAmbience('ice', 1);
      audio.setAmbienceLevel(0.03, 60);
      audio.setLoop('scan', 0.5);
      audio.setRealityView(true);
      audio.setUnderWater(true);
      audio.setMood({ discoveries: 0.4, stones: 1, isResting: true, isInDanger: true, pace: 0.5, hint: 1 });
      audio.hush('warp-jump');
      audio.arrive();
      audio.setWind(0.5);
      audio.singStone(2, true);
      audio.play('scan-done');
      audio.play('land', { strength: 1, ground: 'lava' });
    }).not.toThrow();
  });
});
