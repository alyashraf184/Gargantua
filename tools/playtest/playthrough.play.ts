import type { Page } from 'playwright-core';
import { afterAll, afterEach, beforeAll, describe, expect, it } from 'vitest';
import { ENDING } from '../../src/config/tuning';
import { FINALE } from '../../src/data/finale';
import { PLANETS } from '../../src/data/planets';
import type { Planet, ScanTarget } from '../../src/data/types';
import { startGame, wait, waitForGame, type Game, type Key } from './browser';
import { LandingRobot } from './landingRobot';
import { allText, waitForScene } from './peek';
import { WalkRobot } from './walkRobot';

/**
 * Plays the whole game in Chrome like a person would, from "New Game" to the
 * credits: with real key presses, and in real time. Takes about ten minutes.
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
  game = await startGame(import.meta.env.MODE === 'show');
  page = game.page;
});
afterAll(() => game.close());
afterEach(() => {
  expect(game.complaints, 'the browser complained').toEqual([]);
});

const press = (key: Key): Promise<void> => page.keyboard.press(key);
const textOf = (selector: string): Promise<string> => page.locator(selector).innerText();
const note = (...words: unknown[]): void => console.log('  ', ...words);

/** Until everything is scanned, only the title may hint at how the game ends. */
async function expectNoSpoiler(): Promise<void> {
  expect(await allText(page)).not.toMatch(/black hole|gargantua/i);
}

it('opens with a fresh title screen', async () => {
  await waitForScene(page, 'Title');
  expect(await page.title()).toBe('Gargantua');
  const buttons = await page.locator('.title button').allInnerTexts();
  expect(buttons).toEqual(['New Game', 'Settings']);
  expect(await allText(page)).not.toMatch(/black hole/i);
  await press('Enter');
  await waitForScene(page, 'StarMap');
});

describe.each(inOrder)('$name', (planet) => {
  it('is suggested on the star map, and can be reached', async () => {
    expect(await textOf('.spot__next')).toBe('Good place to go next');
    // The suggested planet is already picked. One Enter goes to "Travel".
    const card = await textOf('.star-map__card');
    expect(card).toContain(planet.name);
    expect(card).toContain(`0 of ${planet.targets.length} scanned`);
    await expectNoSpoiler();
    await press('Enter');
    await press('Enter');
    await waitForScene(page, 'Travel');
    await expectNoSpoiler();
    await waitForScene(page, 'Landing');
  });

  it('can be landed on', async () => {
    const robot = new LandingRobot(page, planet);
    if (planet.visitOrder === 2) await crashTwiceAndAskForHelp(robot);
    else await flyUntilDown(robot);
    await waitForScene(page, 'Surface', 60);
    await expectNoSpoiler();
  });

  it('can be explored completely, on foot', async () => {
    const robot = new WalkRobot(page, planet);
    for (const [index, target] of planet.targets.entries()) {
      await robot.goToTarget(target);
      await scan(target);
      found++;
      expect(await textOf('.hud')).toContain(`${index + 1} of ${planet.targets.length}`);
      if (found === 2) await useReality(planet);
      if (found === 3) await refresh(planet);
    }
    note(planet.name, JSON.stringify(robot.statistics));
    await robot.goToShip();
    await page.keyboard.down('KeyE');
    await waitForScene(page, 'StarMap');
    await page.keyboard.up('KeyE');
    expect(await textOf('.star-map__total')).toContain(`${found}/${total}`);
  });
});

describe('the ending', () => {
  it('shows itself once everything is found, and says nothing', async () => {
    const secret = page.locator('.spot--secret');
    expect(await secret.count()).toBe(0);
    await secret.waitFor({ timeout: 15_000 });
    expect(await secret.innerText()).toBe('?');
    await expectNoSpoiler();
  });

  it('is still there after a refresh', async () => {
    await page.reload();
    await waitForGame(page);
    await waitForScene(page, 'Title');
    expect(await page.locator('.title button').allInnerTexts()).toContain('Continue');
    await press('Enter');
    await waitForScene(page, 'StarMap');
    await page.locator('.spot--secret').waitFor({ timeout: 15_000 });
  });

  it('flies calmly to the dark, and to the credits', async () => {
    await flyToTheDark();
    await page.waitForSelector('.credits', { timeout: 60_000 });
    expect(await textOf('.credits')).toContain('Thank you');
    await wait(1);
    await press('Enter');
    await waitForScene(page, 'StarMap');
  });

  it('adds a bonus page to the logbook, which does not count', async () => {
    await press('KeyL');
    const tab = page.getByRole('tab', { name: FINALE.title });
    await tab.click();
    // The page shows this line in capital letters.
    const bonus = (await textOf('.bonus-page')).toLowerCase();
    expect(bonus).toContain(FINALE.countNote.toLowerCase());
    await press('Escape');
    expect(await textOf('.star-map__total')).toContain(`${total}/${total}`);
  });

  it('can be seen again, also after a refresh', async () => {
    await page.reload();
    await waitForGame(page);
    await waitForScene(page, 'Title');
    await press('Enter');
    await waitForScene(page, 'StarMap');
    await lookAround();
    await page.locator('.spot--secret').click();
    await page.getByRole('button', { name: 'Fly there again' }).click();
    await waitForScene(page, 'Ending');
  });
});

/* ---------- the parts of the story ---------- */

async function flyUntilDown(robot: LandingRobot): Promise<void> {
  for (let attempt = 1; attempt <= 3; attempt++) {
    await robot.land();
    await page.waitForSelector('.down-banner, .bump-card');
    const isDown = (await page.locator('.down-banner').count()) > 0;
    note(isDown ? `landed on try ${attempt}` : `bumped: ${await textOf('.bump-card h2')}`);
    if (isDown) return;
    await lookAround();
    await press('Enter');
  }
  throw new Error('The robot could not land in three tries.');
}

/** A new card or screen ignores the player for a moment, so nothing is pressed by accident. */
const lookAround = (): Promise<void> => wait(1);

async function crashTwiceAndAskForHelp(robot: LandingRobot): Promise<void> {
  await robot.crash();
  expect(await page.locator('.bump-card button').count()).toBe(1);
  await lookAround();
  await press('Enter');
  await wait(1.5);
  await robot.crash();
  const help = page.getByRole('button', { name: 'Let the autopilot land' });
  expect(await help.count()).toBe(1);
  await lookAround();
  await help.click();
  await page.waitForSelector('.down-banner', { timeout: 60_000 });
  note('the autopilot landed after two bumps');
}

async function scan(target: ScanTarget): Promise<void> {
  expect(await textOf('.hud__prompt')).toContain('Hold to scan');
  await page.keyboard.down('KeyE');
  await page.waitForSelector('.scan-card', { timeout: 4000 });
  await page.keyboard.up('KeyE');
  const card = await textOf('.scan-card');
  expect(card.toLowerCase()).toContain(target.tag);
  for (const text of [target.title, target.story.join(' '), target.compare]) {
    expect(withoutSpecialSpaces(card)).toContain(text);
  }
  await expectNoSpoiler();
  await lookAround();
  await press('KeyE');
  await page.waitForSelector('.scan-card', { state: 'detached' });
  note('scanned:', target.title);
}

const withoutSpecialSpaces = (text: string): string => text.replaceAll('\u00a0', ' ');

async function useReality(planet: Planet): Promise<void> {
  await press('KeyR');
  await page.waitForSelector('.world-label');
  const labels = (await page.locator('.world-label').allInnerTexts()).join(' ');
  expect(labels.toLowerCase()).toContain('imagined');
  await press('KeyR');
  await press('KeyL');
  expect(await textOf('.logbook')).toContain(planet.nickname);
  await press('KeyL');
}

/** Closing the tab in the middle of a planet must not lose anything. */
async function refresh(planet: Planet): Promise<void> {
  await page.reload();
  await waitForGame(page);
  await waitForScene(page, 'Title');
  expect(await textOf('.title')).toContain(`${found} of ${total} discoveries`);
  await press('Enter');
  await waitForScene(page, 'StarMap');
  await press('Enter');
  await press('Enter');
  await waitForScene(page, 'Landing');
  await flyUntilDown(new LandingRobot(page, planet));
  await waitForScene(page, 'Surface', 60);
  note('refreshed the page, and nothing was lost');
}

async function flyToTheDark(): Promise<void> {
  await page.locator('.spot--secret').click();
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

  await page.waitForSelector('.ending-scan');
  await page.keyboard.down('KeyE');
  await page.waitForSelector('.final-card', { timeout: 10_000 });
  await page.keyboard.up('KeyE');
  const card = await textOf('.final-card');
  for (const line of [...FINALE.measured.story, ...FINALE.imagined.story]) {
    expect(withoutSpecialSpaces(card)).toContain(line);
  }
  await lookAround();
  await press('Enter');
  await page.waitForSelector('.ending-invite');
  await press('KeyR');
  await page.waitForSelector('.star-label');
  const real = (await page.locator('.star-label').allInnerTexts()).join(' ').toLowerCase();
  expect(real.match(/measured/g)).toHaveLength(3);
  await page.waitForSelector('.ending-words--closing', { timeout: 40_000 });
}
