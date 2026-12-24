import { afterAll, beforeAll, expect, it } from 'vitest';
import { PLANETS } from '../../src/data/planets';
import { startGame, type Game } from './browser';
import { waitForScene } from './peek';
import { WalkRobot } from './walkRobot';

let game: Game;
beforeAll(async () => {
  game = await startGame(false);
});
afterAll(() => game.close());

it.each(PLANETS)('walks everywhere on $name', async (planet) => {
  const { page } = game;
  await waitForScene(page, await page.evaluate(() => window.gargantua.game.scene.getScenes(true)[0]!.scene.key));
  await page.evaluate((planetId) => {
    const scene = window.gargantua.game.scene.getScenes(true)[0] as unknown as { goTo(key: string, data: object): void };
    scene.goTo('Surface', { planetId });
  }, planet.id);
  await waitForScene(page, 'Surface');
  const robot = new WalkRobot(page, planet);
  for (const target of planet.targets) {
    const from = performance.now();
    await robot.goToTarget(target);
    console.log(planet.name, '→', target.title, `${((performance.now() - from) / 1000).toFixed(1)} s`, JSON.stringify(robot.statistics));
  }
  await robot.goToShip();
  expect(game.complaints).toEqual([]);
});
