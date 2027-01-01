import type { Page } from 'playwright-core';
import type { Place } from '../../src/logic/comfort';
import type { Lander } from '../../src/logic/lander';
import type { ShowKind } from '../../src/logic/skyShow';
import type { Walker } from '../../src/logic/walker';

/**
 * Looks inside the running game. The robot plays with real keys only, but it has
 * no eyes, so it needs to ask where it is. This works in the dev version, where
 * main.ts puts the game into `window.gargantua`. The finished game has no such
 * door.
 */

interface SurfaceParts {
  explorer: { walker: Walker };
  suit: { level: number; place: Place };
  sky?: { show: { seen: Record<ShowKind, number> } };
  quest?: { run: { meteors: { caught: number } } };
}

/** What the sky has shown on this visit, since the last refresh. */
export interface SkySeen extends Record<ShowKind, number> {
  /** Shards that the explorer caught during the last rain. */
  caught: number;
}

interface LandingParts {
  stage: 'flying' | 'bumped' | 'lifting' | 'down';
  descent: { lander: Lander };
}

declare global {
  interface Window {
    gargantua: {
      game: {
        scene: { getScene(key: string): unknown; getScenes(isActive: boolean): { scene: { key: string } }[] };
      };
      services: { ui: { isMenuOpen: boolean }; curtain: { isBusy: boolean } };
    };
  }
}

export interface OnSurface {
  walker: Walker;
  comfort: number;
  place: Place;
  isBusy: boolean;
}

export function lookAround(page: Page): Promise<OnSurface> {
  return page.evaluate(() => {
    const { game, services } = window.gargantua;
    const { explorer, suit } = game.scene.getScene('Surface') as SurfaceParts;
    return {
      walker: { ...explorer.walker },
      comfort: suit.level,
      place: suit.place,
      isBusy: services.curtain.isBusy || services.ui.isMenuOpen,
    };
  });
}

/** @returns undefined on planets whose sky has no big moments */
export function skySeen(page: Page): Promise<SkySeen | undefined> {
  return page.evaluate(() => {
    const { sky, quest } = window.gargantua.game.scene.getScene('Surface') as SurfaceParts;
    return sky && { ...sky.show.seen, caught: quest?.run.meteors.caught ?? 0 };
  });
}

/** The same during a landing. */
export function lookOut(page: Page): Promise<{ stage: LandingParts['stage']; lander: Lander }> {
  return page.evaluate(() => {
    const { stage, descent } = window.gargantua.game.scene.getScene('Landing') as LandingParts;
    return { stage, lander: { ...descent.lander } };
  });
}

/** Everything written inside the game, also the parts that only screen readers get. */
export function allText(page: Page): Promise<string> {
  return page.evaluate(() => {
    const labels = [...document.querySelectorAll('[aria-label], [title]')].map(
      (element) => `${element.getAttribute('aria-label')} ${element.getAttribute('title')}`,
    );
    return [document.querySelector('#stage')?.textContent, ...labels].join(' ');
  });
}

/** Which screen is showing, for example "Surface". */
export function currentScene(page: Page): Promise<string | undefined> {
  return page.evaluate(() => window.gargantua.game.scene.getScenes(true)[0]?.scene.key);
}

/** Waits until a screen is there and the curtain in front of it has opened. */
export async function waitForScene(page: Page, key: string, seconds = 30): Promise<void> {
  await page.waitForFunction(
    (wanted) => {
      const { game, services } = window.gargantua;
      const isThere = game.scene.getScenes(true).some(({ scene }) => scene.key === wanted);
      return isThere && !services.curtain.isBusy;
    },
    key,
    { timeout: seconds * 1000 },
  );
}
