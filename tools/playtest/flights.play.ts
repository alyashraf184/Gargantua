import type { Page } from 'playwright-core';
import { afterAll, afterEach, beforeAll, describe, expect, it } from 'vitest';
import { flightOf } from '../../src/data/flights';
import { PLANETS } from '../../src/data/planets';
import { startGame, wait, type Game, type Key } from './browser';
import { FlightRobot } from './flightRobot';
import { waitForScene } from './peek';
import { note, textOf } from './playerSteps';

/**
 * Flies to all nine planets, one after the other, without walking on any of them. It takes about ten
 * minutes. The big robot needs an hour, because it also lands, walks and repairs.
 */

let game: Game;
let page: Page;

beforeAll(async () => {
  game = await startGame('flights');
  page = game.page;
  await page.evaluate(() => (window.gargantua.services as unknown as { save: { startNewGame(): void } }).save.startNewGame());
});
afterAll(() => game.close());
afterEach(() => {
  expect(game.complaints, 'the browser complained').toEqual([]);
});

const startFlight = async (planetId: string): Promise<void> => {
  await page.evaluate((id) => {
    const [now] = window.gargantua.game.scene.getScenes(true) as unknown as { goTo(key: string, data: object): void }[];
    now!.goTo('Flight', { planetId: id });
  }, planetId);
  await waitForScene(page, 'Flight', 30);
};
const look = (): Promise<{ speed: number; usual: number }> =>
  page.evaluate(() => {
    const { run } = window.gargantua.game.scene.getScene('Flight') as unknown as { run: { speed: number; course: { speed: number } } };
    return { speed: run.speed, usual: run.course.speed };
  });

it('flies faster as long as you go to the right', async () => {
  await startFlight(PLANETS[0]!.id);
  // The first flight of all begins with a short lesson.
  await wait(3.5);
  const hold = async (key: Key, seconds: number): Promise<void> => {
    await page.keyboard.down(key);
    await wait(seconds);
    await page.keyboard.up(key);
  };
  await hold('KeyD', 2.5);
  const fast = await look();
  expect(fast.speed).toBeGreaterThan(fast.usual * 1.5);
  await hold('KeyA', 3.5);
  const slow = await look();
  expect(slow.speed).toBeLessThan(slow.usual);
});

describe.each(PLANETS.filter(({ id }) => flightOf(id)).sort((a, b) => a.visitOrder - b.visitOrder))('the flight to $name', (planet) => {
  it('can be flown, and ends in front of the planet', async () => {
    await startFlight(planet.id);
    note(planet.name, JSON.stringify(await new FlightRobot(page).fly()));
    await page.locator('.arrival').waitFor();
    expect(await textOf(page, '.arrival')).toContain(planet.name);
    // Nobody presses a key. After the view, the landing begins by itself.
    await waitForScene(page, 'Landing', 20);
  });
});

it('never shows words on top of other words', () => {
  expect(game.crossedWords).toEqual([]);
});
