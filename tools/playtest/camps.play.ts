import type { Page } from 'playwright-core';
import { afterAll, afterEach, beforeAll, describe, expect, it } from 'vitest';
import { TEA } from '../../src/config/tuning';
import { CAMPS, FIRST_TEA, keepsakeId, teaId } from '../../src/data/camps';
import { MEETING, insideTalk } from '../../src/data/story';
import { planetById } from '../../src/data/planets';
import { startGame, wait, type Game } from './browser';
import { lookAround as look, waitForScene } from './peek';
import { note } from './playerSteps';

/**
 * Drinks tea at all nine camps of Lima, with real keys, and then brings her everything that
 * she forgot. The big robot is on a mission and has no time for that.
 */

let game: Game;
let page: Page;

beforeAll(async () => {
  game = await startGame('camps');
  page = game.page;
  await page.evaluate(() => (window.gargantua.services as unknown as { save: { startNewGame(): void } }).save.startNewGame());
});
afterAll(() => game.close());
afterEach(() => {
  expect(game.complaints, 'the browser complained').toEqual([]);
});

const goTo = async (scene: string, data: object): Promise<void> => {
  await page.evaluate(
    ([scene, data]) => {
      const [now] = window.gargantua.game.scene.getScenes(true) as unknown as { goTo(key: string, data: object): void }[];
      now!.goTo(scene as string, data as object);
    },
    [scene, data] as const,
  );
  await waitForScene(page, scene, 60);
};
const steps = (): Promise<string[]> =>
  page.evaluate(() => [...(window.gargantua.services as unknown as { save: { steps: Set<string> } }).save.steps]);
const thought = (text: string): Promise<void> => page.locator('.thought--shown', { hasText: text }).waitFor({ timeout: 12_000 });

describe.each(CAMPS.map((camp, index) => ({ ...camp, index, name: planetById(camp.planetId).name })))('the camp on $name', ({ planetId, x, index, keepsake }) => {
  it('invites you to sit down, gives you what she forgot, and lets you go again', async () => {
    await goTo('Surface', { planetId, startX: x - 30 });
    await page.locator('.hud__prompt', { hasText: 'Hold to sit down' }).waitFor({ timeout: 20_000 });
    await page.keyboard.down('KeyE');
    await page.waitForFunction((id) => (window.gargantua.services as unknown as { save: { steps: Set<string> } }).save.steps.has(id), teaId(planetId), { timeout: 5000 });
    await page.keyboard.up('KeyE');
    if (index === 0) await thought(FIRST_TEA);
    await thought(keepsake.thought);
    expect(await steps()).toContain(keepsakeId(planetId));
    const { walker } = await look(page);
    expect(walker.x).toBeCloseTo(x - TEA.seat);
    // One step, and you are back on your feet.
    await page.keyboard.down('KeyA');
    await wait(0.5);
    await page.keyboard.up('KeyA');
    expect((await look(page)).walker.x).toBeLessThan(x - TEA.seat - 20);
    note('had tea on', planetId);
  });
});

it('shows all nine things in the logbook', async () => {
  await page.keyboard.press('KeyL');
  await page.getByRole('tab', { name: 'Lima' }).click();
  expect(await page.locator('.forgotten__place').count()).toBe(CAMPS.length);
  expect(await page.locator('.forgotten__place--empty').count()).toBe(0);
  await wait(0.5);
  await page.keyboard.press('Escape');
});

it('brings everything back to her, and sits down on the cushion that was always empty', async () => {
  await page.evaluate(() => (window.gargantua.services as unknown as { save: { markEndingSeen(): void } }).save.markEndingSeen());
  await goTo('Ending', {});
  await wait(2);
  await page.keyboard.press('Enter');
  const talk = [...MEETING, ...insideTalk(CAMPS.map((camp) => camp.keepsake))];
  for (const { text } of talk) await page.locator('.lima--on', { hasText: text }).waitFor({ timeout: 30_000 });
  await page.waitForSelector('.ending-words--tea', { timeout: 40_000 });
  await wait(1);
  await page.keyboard.press('Enter');
  await page.waitForSelector('.ending-scan', { timeout: 15_000 });
});

it('never shows words on top of other words', () => {
  expect(game.crossedWords).toEqual([]);
});
