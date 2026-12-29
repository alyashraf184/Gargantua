import type { Page } from 'playwright-core';
import { wakeLivePlayer } from './browser';
import type { FlightReport } from './livePilot';

/** Flies the ship through a whole level of the real game. */
export class FlightRobot {
  constructor(private readonly page: Page) {}

  /** From the start to the planet, with as many tries as it needs. */
  async fly(): Promise<FlightReport> {
    await wakeLivePlayer(this.page);
    return this.page.evaluate(() => window.livePlayer!.fly());
  }

  /** Does nothing at all. Where comets take aim, that always ends with a crash. */
  async crashUntilSomebodyHelps(): Promise<void> {
    await this.page.waitForSelector('.bump-card', { timeout: 120_000 });
  }
}
