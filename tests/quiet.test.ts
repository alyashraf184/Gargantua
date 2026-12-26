import { describe, expect, it } from 'vitest';
import { REST, THOUGHTS } from '../src/config/tuning';
import { PLANETS } from '../src/data/planets';
import { Rest } from '../src/logic/rest';
import { ThoughtFinder } from '../src/logic/thoughts';
import { gustAt } from '../src/logic/wind';

const FRAME = 1 / 60;
const pass = (seconds: number, frame: () => void): void => {
  for (let i = 0; i < seconds / FRAME; i++) frame();
};

describe('resting', () => {
  it('begins after a while without input, and ends with the first key', () => {
    const rest = new Rest();
    pass(REST.afterSeconds - 0.5, () => rest.update(FRAME, false));
    expect(rest.isResting).toBe(false);
    expect(rest.amount).toBe(0);
    pass(6, () => rest.update(FRAME, false));
    expect(rest.isResting).toBe(true);
    expect(rest.amount).toBeGreaterThan(0.95);
    rest.update(FRAME, true);
    expect(rest.isResting).toBe(false);
    pass(1, () => rest.update(FRAME, true));
    expect(rest.amount).toBeLessThan(0.01);
  });
});

describe('thoughts', () => {
  const here = { from: 100, to: 200, text: 'Here.' };
  const upHere = { from: 100, to: 200, above: 300, text: 'Up here.' };

  it('come one at a time, once, with quiet in between', () => {
    const finder = new ThoughtFinder([here, { ...here, text: 'Still here.' }]);
    expect(finder.update(1, 150, 500)).toBeUndefined();
    expect(finder.update(THOUGHTS.firstAfterSeconds, 150, 500)?.text).toBe('Here.');
    expect(finder.update(1, 150, 500)).toBeUndefined();
    expect(finder.update(THOUGHTS.pauseSeconds, 150, 500)?.text).toBe('Still here.');
    expect(finder.update(1000, 150, 500)).toBeUndefined();
  });

  it('that belong to a high place wait until somebody is up there', () => {
    const finder = new ThoughtFinder([upHere]);
    expect(finder.update(1000, 150, 500)).toBeUndefined();
    expect(finder.update(1, 150, 250)?.text).toBe('Up here.');
  });

  it.each(PLANETS)('on $name are short, and inside the world', ({ thoughts, layout }) => {
    for (const { from, to, text } of thoughts) {
      expect(from).toBeLessThan(to);
      expect(from).toBeGreaterThan(0);
      expect(to).toBeLessThan(layout.width);
      // Longer ones would touch the box of the radio.
      expect(text.length, text).toBeLessThan(58);
    }
  });
});

describe('wind', () => {
  it('is mostly calm, sometimes strong, and never jumps', () => {
    const minutes = Array.from({ length: 60 * 60 * 10 }, (_, i) => gustAt(i * FRAME));
    expect(Math.min(...minutes)).toBe(0);
    expect(Math.max(...minutes)).toBeGreaterThan(0.9);
    expect(minutes.filter((gust) => gust > 0.5).length / minutes.length).toBeLessThan(0.3);
    for (let i = 1; i < minutes.length; i++) {
      expect(Math.abs(minutes[i] - minutes[i - 1])).toBeLessThan(0.03);
    }
  });
});
