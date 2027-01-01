import type { Page } from 'playwright-core';
import { afterAll, beforeAll, expect, it } from 'vitest';
import type { MissionStep } from '../../src/data/adventure';
import { adventureOf } from '../../src/data/adventures';
import { PLANETS } from '../../src/data/planets';
import type { Goal } from '../../src/logic/goal';
import { startGame, wait, type Game } from './browser';
import { waitForScene } from './peek';

/**
 * The goal is always on the screen, so nothing may ever cover it. This puts every goal of the
 * game between the boxes in the two upper corners, and measures how much room is left.
 */

const LEAST_ROOM = 8;

let game: Game;
let page: Page;

beforeAll(async () => {
  game = await startGame('goals');
  page = game.page;
  await page.evaluate(() => {
    const [scene] = window.gargantua.game.scene.getScenes(true) as unknown as { goTo(key: string, data: object): void }[];
    scene!.goTo('Surface', { planetId: 'trappist-1e' });
  });
  await waitForScene(page, 'Surface', 60);
  await wait(6);
});
afterAll(() => game.close());

/** With everything next to it that could ever be there. */
function widest(about: string, step: MissionStep): Goal {
  const way = step.do === 'collect' ? step.way?.is : undefined;
  const hasClock = way === 'melting' || (step.do === 'reach' && step.within !== undefined);
  return {
    about,
    text: step.text,
    isSoft: true,
    ...((step.do === 'collect' || step.do === 'calm') && { found: { count: 3, total: 3 } }),
    ...(hasClock && { left: 88 }),
    ...(way === 'hidden' && { loudness: 0.6 }),
  };
}
const goals = PLANETS.flatMap(({ id }) => {
  const { mission } = adventureOf(id)!;
  return mission.steps.map((step) => widest(mission.title, step));
});

it.each([false, true])('has room for every goal, also next to all counters (larger text: %s)', async (largerText) => {
  const tooClose = await page.evaluate(
    async ([goals, largerText, leastRoom]) => {
      interface Parts {
        scene: { pause(): void };
        hud: {
          goal: { set(goal: Goal): void };
          setCounter(name: 'scans' | 'shards', isOn: boolean): void;
          setScans(found: number, total: number): void;
          setShards(found: number, total: number): void;
          setComfort(level: number, place: 'harsh'): void;
        };
      }
      const { game, services } = window.gargantua as unknown as {
        game: { scene: { getScene(key: string): Parts } };
        services: { settings: { change(changes: object): void } };
      };
      services.settings.change({ largerText });
      const { scene, hud } = game.scene.getScene('Surface');
      // From here on, nobody else changes the boxes.
      scene.pause();
      hud.setScans(4, 5);
      hud.setShards(18, 20);
      hud.setCounter('scans', true);
      hud.setCounter('shards', true);
      hud.setComfort(0.4, 'harsh');
      // A goal that was still big needs a moment to fly up to its place.
      hud.goal.set(goals[0]!);
      await new Promise((done) => setTimeout(done, 1000));
      const boxOf = (element: Element): DOMRect => element.getBoundingClientRect();
      const others = [...document.querySelectorAll('.hud__corner > *, .hud__buttons, .hud__counts')];
      return goals.flatMap((goal) => {
        hud.goal.set(goal);
        const box = boxOf(document.querySelector('.goal')!);
        return others.flatMap((other) => {
          const { left, right, top, bottom, width } = boxOf(other);
          const isBeside = width > 0 && top < box.bottom && bottom > box.top;
          const room = Math.max(left - box.right, box.left - right);
          return isBeside && room < leastRoom ? [`${goal.text}: ${Math.round(room)} next to ${other.className}`] : [];
        });
      });
    },
    [goals, largerText, LEAST_ROOM] as const,
  );
  expect(tooClose).toEqual([]);
});

/** Every robot has a watcher. If it were blind, nobody would notice. */
it('has a watcher that sees words on top of other words', async () => {
  expect(game.crossedWords).toEqual([]);
  await page.evaluate(() => {
    for (const text of ['One of these', 'is in the way']) {
      const words = document.createElement('p');
      words.textContent = text;
      words.style.cssText = 'position: absolute; top: 400px; left: 300px; white-space: nowrap';
      document.querySelector('#ui')!.append(words);
    }
  });
  await wait(2);
  expect(game.crossedWords).toHaveLength(1);
});
