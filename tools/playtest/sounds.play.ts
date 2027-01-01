import type { Page } from 'playwright-core';
import { afterAll, beforeAll, expect, it } from 'vitest';
import type { Sound, SoundOptions } from '../../src/audio/gameAudio';
import { startEmptyPage, type Game } from './browser';
import type { Measured } from './liveEar';
import { note } from './playerSteps';

/**
 * Plays every short sound of the game without speakers, and measures it. Other tests cannot
 * hear that a sound is far too quiet, and nobody misses a sound that they do not know.
 */

/** The click of a button is about -52, a footstep about -42, and the end of a mission about -15. */
const LOUDNESS = { quietest: -56, loudest: -10 };
/** Several sounds can come at once, so each of them has to leave some room. */
const HIGHEST_PEAK = -4;

let game: Game;
let page: Page;

beforeAll(async () => {
  game = await startEmptyPage('sounds');
  page = game.page;
  await page.addScriptTag({ type: 'module', url: '/tools/playtest/liveEar.ts' });
  await page.waitForFunction(() => window.liveEar !== undefined);
});
afterAll(() => game.close());

const measure = (sound: Sound, options: SoundOptions = {}): Promise<Measured> =>
  page.evaluate(([sound, options]) => window.liveEar!.measure(sound, options), [sound, options] as const);

it('can hear every sound of the game, and none of them is distorted', async () => {
  const sounds = await page.evaluate(() => window.liveEar!.sounds);
  expect(sounds.length).toBeGreaterThan(50);
  const wrong: string[] = [];
  for (const sound of sounds) {
    const { loudness, peak } = await measure(sound);
    const line = `${sound.padEnd(18)} loudness ${loudness.toFixed(1).padStart(6)}, peak ${peak.toFixed(1).padStart(6)}`;
    note(line);
    if (loudness < LOUDNESS.quietest || loudness > LOUDNESS.loudest || peak > HIGHEST_PEAK) wrong.push(line);
  }
  expect(wrong).toEqual([]);
});

it('makes the name of the game the loudest moment of the opening, after real silence', async () => {
  const title = await measure('title-drop');
  for (const sound of ['deep-hum', 'ship-passes', 'her-light', 'light-out', 'rush'] as const) {
    expect((await measure(sound)).loudness, sound).toBeLessThan(title.loudness);
  }
});

it('lets the song of the nine lights grow with every light', async () => {
  const one = await measure('limas-song', { notes: [0] });
  const all = await measure('limas-song');
  expect(all.loudness).toBeGreaterThan(one.loudness);
  // But a quiet beginning must not become a loud end.
  expect(all.loudness - one.loudness).toBeLessThan(8);
});
