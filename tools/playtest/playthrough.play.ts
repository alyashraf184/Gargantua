import type { Page } from 'playwright-core';
import { afterAll, afterEach, beforeAll, describe, expect, it } from 'vitest';
import { ENDING } from '../../src/config/tuning';
import { adventureOf } from '../../src/data/adventures';
import { FINALE } from '../../src/data/finale';
import { insideTalk, MEETING, messageOf, OPENING, TITLE } from '../../src/data/story';
import { flightOf } from '../../src/data/flights';
import { PLANETS } from '../../src/data/planets';
import type { Planet } from '../../src/data/types';
import { upgradeById } from '../../src/data/upgrades';
import { NAMED_STARS } from '../../src/space/ending/namedStars';
import { AdventureRobot } from './adventureRobot';
import { startGame, wait, waitForGame, type Game, type Key } from './browser';
import { FlightRobot } from './flightRobot';
import { LandingRobot } from './landingRobot';
import { allText, skySeen, waitForScene } from './peek';
import { click, expectNoSpoiler, flipCalmMode, flyUntilDown, lookAround, note, read, textOf, waitForLessons } from './playerSteps';

/**
 * Plays the whole game in Chrome like a person would, from "New Game" to the
 * credits: with real key presses, and in real time. It takes about an hour, because
 * the robot fights, hides and repairs its way through every mission.
 *
 *   npm run playtest        plays in the background
 *   npm run playtest:show   opens a window, so you can watch the robot
 */

let game: Game;
let page: Page;
let found = 0;
const total = PLANETS.reduce((sum, { targets }) => sum + targets.length, 0);
const inOrder = [...PLANETS].sort((a, b) => a.visitOrder - b.visitOrder);

beforeAll(async () => {
  game = await startGame('playthrough');
  page = game.page;
});
afterAll(() => game.close());
afterEach(() => {
  expect(game.complaints, 'the browser complained').toEqual([]);
});

const press = (key: Key): Promise<void> => page.keyboard.press(key);
/** The style of the page writes them in capital letters. */
const titleWords = async (): Promise<string[]> =>
  (await page.locator('.title button').allInnerTexts()).map((word) => word.toLowerCase());

it('opens with a fresh title screen', async () => {
  await waitForScene(page, 'Title');
  expect(await page.title()).toBe('Gargantua');
  expect(await titleWords()).toEqual(['new game', 'settings', 'credits']);
  expect(await allText(page)).not.toMatch(/black hole/i);
  await press('Enter');
  await waitForScene(page, 'Opening');
});

it('tells how it all began', async () => {
  for (const line of OPENING) await page.locator('.opening__words', { hasText: line }).waitFor({ timeout: 20_000 });
  await expectNoSpoiler(page);
  // The opening ends with the name of the game. That is a title, and nobody says what it means.
  await page.locator('.opening__title', { hasText: TITLE }).waitFor();
  await waitForScene(page, 'StarMap');
  await expectNoSpoiler(page);
  await expectGoal(`Fly to ${inOrder[0]!.name}`);
});

describe.each(inOrder)('$name', (planet) => {
  it('is suggested on the star map, and can be reached', async () => {
    await waitForLessons(page);
    expect(await textOf(page, '.spot__next')).toBe('Next stop');
    await expectOnlyOpenUpTo(planet);
    if (!adventureOf(planet.id)?.needs) await expectGoal(`Fly to ${planet.name}`);
    // The suggested planet is already picked. One Enter goes to "Travel".
    const card = await textOf(page, '.star-map__card');
    expect(card).toContain(planet.name);
    const { brief, mission, needs } = adventureOf(planet.id) ?? {};
    expect(card).toContain(needs?.why ?? brief?.news);
    // The details wait behind a button. The up key then leads back to the planet.
    await click(page.getByRole('button', { name: `More about ${planet.name}` }));
    const details = await textOf(page, '.star-map__card');
    expect(details).toContain(`0 of ${planet.targets.length}`);
    expect(details).toContain(mission?.title);
    await click(page.getByRole('button', { name: `Less about ${planet.name}` }));
    await press('ArrowUp');
    await expectNoSpoiler(page);
    // After the workshop, the "Travel" button is already picked.
    if (needs) await buildWhatItNeeds(planet);
    else await press('Enter');
    await press('Enter');
    if (flightOf(planet.id)) await flyThere(planet);
    else await waitForScene(page, 'Travel');
    await expectNoSpoiler(page);
    await waitForScene(page, 'Landing');
  });

  it('can be landed on', async () => {
    if (planet.visitOrder === 2) await crashTwiceAndAskForHelp(new LandingRobot(page, planet));
    else await flyUntilDown(page, planet);
    await waitForScene(page, 'Surface', 60);
    await expectNoSpoiler(page);
  });

  it('can be explored completely, with all its dangers', async () => {
    const adventure = adventureOf(planet.id);
    if (!adventure) throw new Error(`There is nothing to do on ${planet.name}.`);
    const robot = new AdventureRobot(page, planet);
    for (const [index, target] of planet.targets.entries()) {
      await robot.scan(target);
      await read(page, target);
      found++;
      // The counter hides again after a moment, but it still knows the number.
      const counter = await page.locator('.hud__count').first().textContent();
      expect(counter).toContain(`${index + 1} of ${planet.targets.length}`);
      if (found === 2) await useReality(planet);
      if (found === 3) await refresh(planet);
    }
    const report = await robot.finishMission();
    // Her machine works again, so she says where she flew next.
    for (const line of messageOf(planet.id).said) {
      await page.locator('.lima', { hasText: line }).waitFor({ timeout: 40_000 });
    }
    note('finished the mission', JSON.stringify(report));
    const sky = await skySeen(page);
    if (sky) {
      note('saw in the sky', JSON.stringify(sky));
      expect(sky.crossing + sky.shower, 'big moments in the sky').toBeGreaterThan(0);
    }
    if (planet.visitOrder === 1) await tryCalmMode();
    await expectGoal('Go back to the ship');
    await robot.goToShip();
    await page.keyboard.down('KeyE');
    await waitForScene(page, 'StarMap');
    await page.keyboard.up('KeyE');
    expect(await textOf(page, '.star-map__total')).toContain(`${found} of ${total} discoveries`);
    expect(await textOf(page, '.star-map__total')).toContain(`${planet.visitOrder} of ${inOrder.length} missions`);
  });
});

describe('the ending', () => {
  it('shows itself once everything is found, and says nothing', async () => {
    const secret = page.locator('.spot--secret');
    expect(await secret.count()).toBe(0);
    await secret.waitFor({ timeout: 15_000 });
    expect(await secret.innerText()).toBe('?');
    await expectNoSpoiler(page);
  });

  it('is still there after a refresh', async () => {
    await page.reload();
    await waitForGame(page);
    await waitForScene(page, 'Title');
    expect(await titleWords()).toContain('continue');
    await press('Enter');
    await waitForScene(page, 'StarMap');
    await page.locator('.spot--secret').waitFor({ timeout: 15_000 });
  });

  it('flies calmly to the dark, and to the credits', async () => {
    await flyToTheDark();
    await page.waitForSelector('.credits', { timeout: 60_000 });
    expect(await textOf(page, '.credits')).toContain('Thank you');
    await wait(1);
    await press('Enter');
    await waitForScene(page, 'StarMap');
  });

  it('adds a bonus page to the logbook, which does not count', async () => {
    await press('KeyL');
    const tab = page.getByRole('tab', { name: FINALE.title });
    await click(tab);
    // The page shows this line in capital letters.
    const bonus = (await textOf(page, '.bonus-page')).toLowerCase();
    expect(bonus).toContain(FINALE.countNote.toLowerCase());
    await press('Escape');
    expect(await textOf(page, '.star-map__total')).toContain(`${total} of ${total} discoveries`);
  });

  it('can be seen again, also after a refresh', async () => {
    await page.reload();
    await waitForGame(page);
    await waitForScene(page, 'Title');
    await press('Enter');
    await waitForScene(page, 'StarMap');
    await click(page.locator('.spot--secret'));
    await click(page.getByRole('button', { name: 'Fly there again' }));
    await waitForScene(page, 'Ending');
  });
});

it('never shows words on top of other words', () => {
  expect(game.crossedWords).toEqual([]);
});

/* ---------- the parts of the story ---------- */

/** At any moment, the screen says what to do. */
async function expectGoal(text: string): Promise<void> {
  await page.locator('.goal__text', { hasText: text }).waitFor({ timeout: 15_000 });
}

/** The story has an order. Whatever comes later cannot be visited yet. */
async function expectOnlyOpenUpTo({ visitOrder }: Planet): Promise<void> {
  for (const { id, visitOrder: when } of inOrder) {
    const isLocked = (await page.locator(`.spot--locked[data-planet="${id}"]`).count()) === 1;
    expect(isLocked, `${id} is locked`).toBe(when > visitOrder);
  }
}

/** On the second way, the robot crashes until the autopilot takes over. */
async function flyThere(planet: Planet): Promise<void> {
  // First the long way at warp speed, and then the last part with your own hands.
  await waitForScene(page, 'Travel');
  await waitForScene(page, 'Flight');
  expect(await page.getByRole('button', { name: 'Skip' }).count()).toBe(0);
  const robot = new FlightRobot(page);
  if (planet.visitOrder === 2) {
    await robot.crashUntilSomebodyHelps();
    await click(page.getByRole('button', { name: 'Let the autopilot fly' }));
    await waitForScene(page, 'Travel');
    note('the autopilot took the long way around after two crashes');
    return;
  }
  const report = await robot.fly();
  note('flew there', JSON.stringify(report));
  await page.waitForSelector('.arrival');
  expect(await textOf(page, '.arrival')).toContain(planet.name);
  await lookAround();
  await press('Enter');
}

/** A planet that is still closed says what is missing, and the workshop builds it. */
async function buildWhatItNeeds({ id, name }: Planet): Promise<void> {
  const needs = adventureOf(id)?.needs;
  if (!needs) return;
  expect(await textOf(page, '.star-map__card')).toContain(needs.why);
  const map = page.locator('.star-map__card');
  expect(await map.getByRole('button', { name: `Travel to ${name}` }).count()).toBe(0);
  await click(map.getByRole('button', { name: 'Workshop' }));
  const upgrade = upgradeById(needs.upgrade);
  await click(page.getByRole('button', { name: `Build ${upgrade.name} for ${upgrade.cost} shards` }));
  // First the shards fly over to it, and only then it is built.
  await page.locator('.workshop__words', { hasText: 'built and tested' }).waitFor({ timeout: 6000 });
  await click(page.getByRole('button', { name: 'Done' }));
  await map.getByRole('button', { name: `Travel to ${name}` }).waitFor();
  note(`built: ${upgrade.name}`);
  await lookAround();
}

async function crashTwiceAndAskForHelp(robot: LandingRobot): Promise<void> {
  await robot.crash();
  expect(await page.locator('.bump-card button').count()).toBe(1);
  await lookAround();
  await press('Enter');
  await wait(1.5);
  await robot.crash();
  const help = page.getByRole('button', { name: 'Let the autopilot land' });
  expect(await help.count()).toBe(1);
  await click(help);
  await page.waitForSelector('.down-banner', { timeout: 60_000 });
  note('the autopilot landed after two bumps');
}

async function useReality(planet: Planet): Promise<void> {
  await press('KeyR');
  await page.waitForSelector('.world-label');
  const labels = (await page.locator('.world-label').allInnerTexts()).join(' ');
  expect(labels.toLowerCase()).toContain('imagined');
  await press('KeyR');
  await press('KeyL');
  expect(await textOf(page, '.logbook')).toContain(planet.nickname);
  await press('KeyL');
}

/** All danger can be switched off in the middle of a planet, and on again. */
async function tryCalmMode(): Promise<void> {
  const flip = async (): Promise<void> => {
    await press('Escape');
    await click(page.getByRole('button', { name: 'Settings' }));
    await flipCalmMode(page);
    await press('Escape');
    await press('Escape');
    await wait(3);
    await waitForScene(page, 'Surface');
  };
  expect(await page.locator('.vitals').count()).toBe(1);
  await flip();
  expect(await page.locator('.vitals').count()).toBe(0);
  await flip();
  expect(await page.locator('.vitals').count()).toBe(1);
  note('switched calm mode on and off');
}

/** Closing the tab in the middle of a planet must not lose anything. */
async function refresh(planet: Planet): Promise<void> {
  await page.reload();
  await waitForGame(page);
  await waitForScene(page, 'Title');
  expect(await textOf(page, '.title')).toContain(`${found} of ${total} discoveries`);
  await press('Enter');
  await waitForScene(page, 'StarMap');
  await waitForLessons(page);
  await press('Enter');
  await press('Enter');
  if (flightOf(planet.id)) {
    // Nobody has to fly the same way twice.
    await waitForScene(page, 'Flight');
    await press('Enter');
  }
  await waitForScene(page, 'Landing');
  await flyUntilDown(page, planet);
  await waitForScene(page, 'Surface', 60);
  note('refreshed the page, and nothing was lost');
}

async function flyToTheDark(): Promise<void> {
  await click(page.locator('.spot--secret'));
  await press('Enter');
  await waitForScene(page, 'Ending');
  const start = performance.now();
  for (const key of ['KeyD', 'KeyW', 'KeyA'] as const) {
    await page.keyboard.down(key);
    await wait(4);
    await page.keyboard.up(key);
  }
  await page.waitForSelector('.ending-name', { timeout: (ENDING.flightSeconds + 20) * 1000 });
  const seconds = (performance.now() - start) / 1000;
  note(`the flight took ${seconds.toFixed(0)} seconds`);
  expect(seconds).toBeGreaterThan(60);
  expect(seconds).toBeLessThan(90);

  for (const { text } of [...MEETING, ...insideTalk([])]) await page.locator('.lima--on', { hasText: text }).waitFor({ timeout: 30_000 });
  // Inside of her ship, nobody asks you to go on. You have to want it.
  await page.waitForSelector('.ending-words--tea', { timeout: 40_000 });
  await wait(1);
  await press('Enter');
  await page.waitForSelector('.ending-scan');
  await page.keyboard.down('KeyE');
  await page.waitForSelector('.final-card', { timeout: 10_000 });
  await page.keyboard.up('KeyE');
  const card = await textOf(page, '.final-card');
  for (const line of [...FINALE.measured.story, ...FINALE.imagined.story]) {
    expect(card).toContain(line);
  }
  await lookAround();
  await press('Enter');
  await page.waitForSelector('.ending-invite');
  await press('KeyR');
  await page.waitForSelector('.star-label');
  const real = (await page.locator('.star-label').allInnerTexts()).join(' ').toLowerCase();
  expect(real.match(/measured/g)).toHaveLength(NAMED_STARS.length);
  await page.waitForSelector('.ending-words--closing', { timeout: 40_000 });
}
