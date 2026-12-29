import type { Page } from 'playwright-core';
import type { Planet, ScanTarget } from '../../src/data/types';
import { wakeLivePlayer } from './browser';
import type { LiveReport } from './livePlayer';

/**
 * Plays an adventure in the real game: it stuns, hides, repairs and runs. The
 * brain has to react in every frame, so it works inside the page.
 */
export class AdventureRobot {
  constructor(
    private readonly page: Page,
    private readonly planet: Planet,
  ) {}

  /** Plays the mission from the first step to the last. */
  async finishMission(): Promise<LiveReport> {
    await wakeLivePlayer(this.page);
    return this.page.evaluate((id) => window.livePlayer!.finishMission(id), this.planet.id);
  }

  /** Goes to a target and scans it, until its card is open. */
  async scan(target: ScanTarget): Promise<void> {
    await wakeLivePlayer(this.page);
    const names = [this.planet.id, target.id] as const;
    await this.page.evaluate(([planetId, id]) => window.livePlayer!.scan(planetId, id), names);
  }

  async goToShip(): Promise<void> {
    await wakeLivePlayer(this.page);
    await this.page.evaluate((id) => window.livePlayer!.goToShip(id), this.planet.id);
  }
}
