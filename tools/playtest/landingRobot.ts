import type { Page } from 'playwright-core';
import type { Planet } from '../../src/data/types';
import { gravityOf } from '../../tests/helpers';
import { SlowHuman } from '../../tests/pilots';
import type { Key } from './browser';
import { lookOut } from './peek';

/** A person needs about this long to react. */
const REACTION_SECONDS = 0.15;

/** Lands the ship by looking at the gauges and pressing real keys. */
export class LandingRobot {
  private readonly down = new Set<Key>();

  constructor(
    private readonly page: Page,
    private readonly planet: Planet,
  ) {}

  /** Flies until the ship is on the ground, gently or not. */
  async land(): Promise<void> {
    const pilot = new SlowHuman(REACTION_SECONDS, () => performance.now() / 1000);
    const gravity = gravityOf(this.planet);
    for (;;) {
      const { stage, lander } = await lookOut(this.page);
      if (stage !== 'flying' && stage !== 'lifting') break;
      const { turn, thrust } = pilot.steer(lander, gravity);
      await this.set('KeyA', turn < 0);
      await this.set('KeyD', turn > 0);
      await this.set('KeyW', thrust);
    }
    for (const key of this.down) await this.page.keyboard.up(key);
    this.down.clear();
  }

  /** Does nothing at all, which always ends with a bump. */
  async crash(): Promise<void> {
    await this.page.waitForSelector('.bump-card', { timeout: 40_000 });
  }

  private async set(key: Key, isDown: boolean): Promise<void> {
    if (isDown === this.down.has(key)) return;
    if (isDown) {
      await this.page.keyboard.down(key);
      this.down.add(key);
    } else {
      await this.page.keyboard.up(key);
      this.down.delete(key);
    }
  }
}
