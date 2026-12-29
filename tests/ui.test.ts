import { describe, expect, it } from 'vitest';
import { keepUnitsTogether } from '../src/ui/dom';
import { letteringPaths } from '../src/ui/lettering';
import { feelingWord } from '../src/ui/suitMeter';

describe('our own lettering', () => {
  it('has a shape for every letter, digit and the hyphen', () => {
    const everything = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789-';
    expect(letteringPaths(everything).letters).toHaveLength(everything.length);
  });

  it('writes the letter of a planet small, like astronomers do', () => {
    const capital = letteringPaths('E').letters[0];
    const planet = letteringPaths('TRAPPIST-1 e').letters.at(-1);
    expect(planet?.path).not.toBe(capital?.path);
  });

  it('puts every letter to the right of the one before', () => {
    const places = letteringPaths('55 Cancri e').letters.map(({ x }) => x);
    expect(places).toEqual([...places].sort((a, b) => a - b));
    expect(new Set(places).size).toBe(places.length);
  });

  it('is empty for an empty text and skips signs it does not know', () => {
    expect(letteringPaths('')).toMatchObject({ letters: [], width: 0 });
    expect(letteringPaths('A?').letters).toHaveLength(1);
  });
});

describe('the words next to the suit meter', () => {
  it('goes from cozy to too cold', () => {
    const words = [1, 0.5, 0.1, 0].map((level) => feelingWord(level, 'harsh', 'cold'));
    expect(words).toEqual(['Cozy', 'Chilly', 'Too cold', 'Too cold']);
  });

  it('goes from warm to too hot, and says when the suit recovers', () => {
    expect(feelingWord(0.9, 'harsh', 'heat')).toBe('Warm');
    expect(feelingWord(0, 'harsh', 'heat')).toBe('Too hot');
    expect(feelingWord(0.2, 'safe', 'heat')).toBe('Cooling down');
    expect(feelingWord(0.9, 'pool', 'heat')).toBe('Hot feet!');
    expect(feelingWord(0.9, 'pool', 'cold')).toBe('Icy water!');
  });
});

describe('numbers and their units', () => {
  it('stay together on one line', () => {
    expect(keepUnitsTogether('about 450 °C or 10 kg.')).toBe('about 450\u00a0°C or 10\u00a0kg.');
  });

  it('leaves other words after a number alone', () => {
    expect(keepUnitsTogether('5 of 15 good things')).toBe('5 of 15 good things');
  });
});
