import type { Page } from 'playwright-core';
import type { Place } from '../../src/logic/comfort';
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
  kit: { planet: { id: string } };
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
