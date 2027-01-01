import type { Locator, Page } from 'playwright-core';
import { expect } from 'vitest';
import type { Planet, ScanTarget } from '../../src/data/types';
import { wait } from './browser';
import { LandingRobot } from './landingRobot';
import { allText } from './peek';
import type { WalkRobot } from './walkRobot';

/** What every player does again and again. Both playthroughs are made of these steps. */

/**
 * What a person reads there. The game glues numbers to their units with a special space,
 * so that "0.82 g" never breaks into two lines. That includes the planet "TRAPPIST-1 g".
 * Nobody can see the difference, so here it becomes a normal space.
 */
export const textOf = async (page: Page, selector: string): Promise<string> =>
  (await page.locator(selector).innerText()).replaceAll('\u00a0', ' ');

export const note = (...words: unknown[]): void => console.log('  ', ...words);

/** A new card or screen ignores the player for a moment, so nothing is pressed by accident. */
export const lookAround = (): Promise<void> => wait(1);

/**
 * Clicks like a person, who has to find the button first. A robot could click in the same
 * moment in which a window opens, and the game ignores that on purpose.
 */
export async function click(target: Locator): Promise<void> {
  await lookAround();
  await target.click();
}

/** The map may have something to explain. That comes a moment after the map itself. */
export async function waitForLessons(page: Page): Promise<void> {
  await wait(3.2);
  await page.locator('.lesson').waitFor({ state: 'detached', timeout: 5000 });
}

/** Flips the switch for calm mode in the settings, which are open already. */
export async function flipCalmMode(page: Page): Promise<void> {
  const calmMode = page.getByRole('switch', { name: 'Calm mode' });
  const wasOn = await calmMode.isChecked();
  await click(calmMode);
  expect(await calmMode.isChecked()).toBe(!wasOn);
}

/** Until everything is scanned, only the name of the game may hint at how the game ends. */
export async function expectNoSpoiler(page: Page): Promise<void> {
  expect(await allText(page)).not.toMatch(/black hole|gargantua/i);
}

/** Tries again after a bump, as often as a patient player would. */
export async function flyUntilDown(page: Page, planet: Planet): Promise<void> {
  const robot = new LandingRobot(page, planet);
  for (let attempt = 1; attempt <= 3; attempt++) {
    await robot.land();
    await page.waitForSelector('.down-banner, .bump-card');
    const isDown = (await page.locator('.down-banner').count()) > 0;
    note(isDown ? `landed on try ${attempt}` : `bumped: ${await textOf(page, '.bump-card h2')}`);
    if (isDown) return;
    await lookAround();
    await page.keyboard.press('Enter');
  }
  throw new Error('The robot could not land in three tries.');
}

export async function walkAndScan(page: Page, robot: WalkRobot, target: ScanTarget): Promise<void> {
  await robot.goToTarget(target);
  expect(await textOf(page, '.hud__prompt')).toContain('Hold to scan');
  await page.keyboard.down('KeyE');
  await page.waitForSelector('.discovery--on', { timeout: 4000 });
  await page.keyboard.up('KeyE');
}

/** The game goes on after a scan. Whoever wants to know more finds everything on the card. */
export async function read(page: Page, target: ScanTarget): Promise<void> {
  // The line about the find may wait until a danger is over. The key works at once.
  await page.keyboard.press('KeyL');
  await page.waitForSelector('.scan-card');
  const card = await textOf(page, '.scan-card');
  expect(card.toLowerCase()).toContain(target.tag);
  for (const text of [target.title, target.story.join(' '), target.compare]) {
    expect(card).toContain(text);
  }
  await expectNoSpoiler(page);
  await lookAround();
  await page.keyboard.press('KeyE');
  await page.waitForSelector('.scan-card', { state: 'detached' });
  note('scanned:', target.title);
}
