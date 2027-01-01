import type { Page } from 'playwright-core';
import { afterAll, afterEach, beforeAll, expect, it } from 'vitest';
import { adventureOf } from '../../src/data/adventures';
import { PLANETS } from '../../src/data/planets';
import { SONG } from '../../src/data/song';
import { insideTalk, MEETING, OPENING } from '../../src/data/story';
import { stepId } from '../../src/logic/adventure/saved';
import { OPENING_ID, SAVE_KEY, SAVE_VERSION } from '../../src/logic/save';
import { startFinishedGame, wait, type Game } from './browser';
import { click, textOf } from './playerSteps';

/**
 * A short visit to the game exactly as it will be on the website. The long playthrough uses
 * the dev server, and there the browser does not follow our security rules.
 *
 * What the browser blocks, it also writes down. So the most important check is at the end of
 * every step: did it complain about anything?
 */

let game: Game;
let page: Page;

beforeAll(async () => {
  game = await startFinishedGame('finished');
  page = game.page;
});
afterAll(() => game.close());
afterEach(() => {
  expect(game.complaints, 'the browser complained').toEqual([]);
});

const onScreen = (selector: string, hasText?: string, seconds = 30): Promise<void> =>
  page.locator(selector, hasText === undefined ? {} : { hasText }).first().waitFor({ timeout: seconds * 1000 });

it('has our security rules in it, and no door for robots', async () => {
  await onScreen('.title');
  const rules = await page.locator('meta[http-equiv="Content-Security-Policy"]').getAttribute('content');
  expect(rules).toContain("default-src 'none'");
  expect(rules).not.toContain('unsafe');
  expect(await page.evaluate(() => 'gargantua' in window)).toBe(false);
});

it('begins with the opening, and then shows the map', async () => {
  await click(page.getByRole('button', { name: 'New Game' }));
  for (const line of OPENING) await onScreen('.opening__words', line);
  await onScreen('.star-map');
  await onScreen('.goal__text', 'Fly to');
});

it('gives every light its own place and its own moment in the song', async () => {
  const lights = await page.locator('.spot--signal .lima-lights__star').evaluateAll((stars) =>
    stars.map((star) => ({
      at: getComputedStyle(star).getPropertyValue('--at').trim(),
      from: getComputedStyle(star).transformOrigin,
    })),
  );
  expect(lights.map(({ at }) => at)).toEqual(SONG.map(({ at }) => `${at}s`));
  expect(new Set(lights.map(({ from }) => from)).size).toBe(SONG.length);
});

it('can be played to the credits by somebody who has seen the end before', async () => {
  const steps = PLANETS.flatMap(({ id }) => adventureOf(id)?.mission.steps.map((_, index) => stepId(id, index)) ?? []);
  const save = { version: SAVE_VERSION, scans: [], steps: [OPENING_ID, ...steps], endingSeen: true, endingOpen: true };
  await page.evaluate(([key, text]) => localStorage.setItem(key!, text!), [SAVE_KEY, JSON.stringify(save)]);
  await page.reload();
  await click(page.getByRole('button', { name: 'Continue' }));
  await onScreen('.goal__text', 'Fly to Gargantua');
  await onScreen('.spot--secret');
  await click(page.locator('.spot--secret'));
  await click(page.getByRole('button', { name: 'Fly there again' }));
  // Enter takes somebody there faster who knows the way.
  await onScreen('.goal__text', 'Fly to her last signal');
  await wait(3);
  await page.keyboard.press('Enter');
  for (const { text } of [...MEETING, ...insideTalk([])]) await onScreen('.lima--on', text);
  // Inside of her ship, nobody asks you to go on. You have to want it.
  await onScreen('.ending-words--tea', undefined, 40);
  await wait(1);
  await page.keyboard.press('Enter');
  await onScreen('.ending-scan');
  await page.keyboard.down('KeyE');
  await onScreen('.final-card');
  await page.keyboard.up('KeyE');
  await wait(1);
  await page.keyboard.press('Enter');
  await onScreen('.ending-invite');
  await wait(1);
  await page.keyboard.press('KeyR');
  await onScreen('.credits', undefined, 60);
  expect(await textOf(page, '.credits')).toContain('Thank you');
  await click(page.getByRole('button', { name: 'Back to the star map' }));
  await onScreen('.goal__about', 'You found Lima');
});

it('never shows words on top of other words', () => {
  expect(game.crossedWords).toEqual([]);
});
