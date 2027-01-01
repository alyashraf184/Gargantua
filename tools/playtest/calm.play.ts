import type { Page } from 'playwright-core';
import { afterAll, afterEach, beforeAll, describe, expect, it } from 'vitest';
import { planetById } from '../../src/data/planets';
import { startGame, type Game } from './browser';
import { waitForScene } from './peek';
import { click, expectNoSpoiler, flipCalmMode, flyUntilDown, lookAround, note, read, textOf, walkAndScan } from './playerSteps';
import { WalkRobot } from './walkRobot';

/**
 * Calm mode is the peaceful version of the game: no danger, no missions, nothing
 * to buy. Here a robot turns it on before its first trip, and explores two planets
 * on foot. One of them is the lava planet, which needs a heat shield otherwise.
 */

let game: Game;
let page: Page;

beforeAll(async () => {
  game = await startGame('calm');
  page = game.page;
});
afterAll(() => game.close());
afterEach(() => {
  expect(game.complaints, 'the browser complained').toEqual([]);
});

it('can be turned on before the first trip', async () => {
  await waitForScene(page, 'Title');
  await click(page.getByRole('button', { name: 'Settings' }));
  await flipCalmMode(page);
  await page.keyboard.press('Escape');
  await click(page.getByRole('button', { name: 'New Game' }));
  await waitForScene(page, 'Opening');
  await lookAround();
  await page.keyboard.press('Enter');
  await waitForScene(page, 'StarMap');
  expect(await page.locator('.star-map__workshop').count()).toBe(0);
});

describe.each(['trappist-1e', '55-cancri-e'].map(planetById))('$name in calm mode', (planet) => {
  it('is open, and the ship flies there on its own', async () => {
    await click(page.locator('.spot', { hasText: planet.name }).first());
    const card = await textOf(page, '.star-map__card');
    expect(card).toContain(planet.name);
    expect(card).not.toMatch(/mission|workshop/i);
    await click(page.getByRole('button', { name: `Travel to ${planet.name}` }));
    await waitForScene(page, 'Travel');
    await waitForScene(page, 'Landing');
    await flyUntilDown(page, planet);
    await waitForScene(page, 'Surface', 60);
  });

  it('can be explored on foot, and nothing hurts', async () => {
    const robot = new WalkRobot(page, planet);
    for (const target of planet.targets) {
      await walkAndScan(page, robot, target);
      await read(page, target);
      expect(await page.locator('.vitals').count()).toBe(0);
    }
    note(planet.name, JSON.stringify(robot.statistics));
    await robot.goToShip();
    await lookAround();
    await page.keyboard.down('KeyE');
    await waitForScene(page, 'StarMap');
    await page.keyboard.up('KeyE');
    await expectNoSpoiler(page);
  });
});

it('never shows words on top of other words', () => {
  expect(game.crossedWords).toEqual([]);
});
