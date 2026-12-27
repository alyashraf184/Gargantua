import { describe, expect, it } from 'vitest';
import { DEFAULT_SETTINGS, parseSettings } from '../src/logic/settings';

describe('settings', () => {
  it('uses the defaults when nothing is saved or the text is damaged', () => {
    expect(parseSettings(null, DEFAULT_SETTINGS)).toEqual(DEFAULT_SETTINGS);
    expect(parseSettings('{oops', DEFAULT_SETTINGS)).toEqual(DEFAULT_SETTINGS);
  });

  it('keeps the good values when one value is damaged', () => {
    const text = JSON.stringify({ volume: 'loud', reducedMotion: true, autoLand: 1 });
    expect(parseSettings(text, DEFAULT_SETTINGS)).toEqual({
      ...DEFAULT_SETTINGS,
      reducedMotion: true,
    });
  });

  it('is an adventure unless somebody asks for calm', () => {
    expect(DEFAULT_SETTINGS.calmMode).toBe(false);
    expect(parseSettings(JSON.stringify({ calmMode: true }), DEFAULT_SETTINGS).calmMode).toBe(true);
    // Settings from before calm mode existed.
    expect(parseSettings(JSON.stringify({ autoLand: true }), DEFAULT_SETTINGS).calmMode).toBe(false);
  });

  it.each([-0.1, 1.1, Number.NaN])('refuses a volume of %s', (volume) => {
    const text = JSON.stringify({ volume });
    expect(parseSettings(text, DEFAULT_SETTINGS).volume).toBe(DEFAULT_SETTINGS.volume);
  });
});
