import type { Page } from 'playwright-core';
import { MOVE, SCAN } from '../../src/config/tuning';
import type { Planet, ScanTarget } from '../../src/data/types';
import type { Move, Spot } from '../../tests/explorer';
import { bodyFor, terrainFor } from '../../tests/helpers';
import { routerFor, type Router } from '../../tests/route';
import { wait, type Key } from './browser';
import { lookAround, type OnSurface } from './peek';

const SECONDS_PER_TICK = 1 / MOVE.ticksPerSecond;
/** Below this comfort, the robot stops in the next safe place to rest. */
const NEEDS_REST = 0.75;
/** After this many moves without arriving, something is wrong. */
const MANY_MOVES = 160;

/** Explores a planet in the real game, by pressing real keys. */
export class WalkRobot {
  private readonly router: Router;
  private readonly braking: number;
  private readonly down = new Set<Key>();
  private comfort = 1;
  /** For the report at the end. */
  readonly statistics = { jumps: 0, rests: 0, rescues: 0, lowestComfort: 1 };

  constructor(
    private readonly page: Page,
    private readonly planet: Planet,
  ) {
    this.router = routerFor(planet);
    this.braking = bodyFor(planet).braking;
  }

  /** Walks and jumps to a target until it can be scanned. */
  goToTarget(target: ScanTarget): Promise<void> {
    const y = target.y ?? terrainFor(this.planet).groundY(target.x);
    return this.goWhere(
      (spot) => Math.abs(spot.x - target.x) < SCAN.reach * 0.6 && Math.abs(spot.y - y) < 40,
    );
  }

  goToShip(): Promise<void> {
    const { shipX } = this.planet.layout;
    return this.goWhere((spot) => Math.abs(spot.x - shipX) < 40);
  }

  private async goWhere(isGoal: (spot: Spot) => boolean): Promise<void> {
    const costs = this.router.costsTo(isGoal);
    for (let i = 0; i < MANY_MOVES; i++) {
      const { walker } = await this.untilStill();
      const plan = this.router.plan(walker, costs);
      if (plan.kind === 'arrived') return;
      if (plan.kind === 'walk') await this.walkTo(walker.x, plan.toX);
      else if (plan.kind === 'move') await this.jump(plan.move);
      else throw new Error(`This robot cannot swim, so it cannot explore ${this.planet.name}.`);
    }
    throw new Error(`The robot got lost on ${this.planet.name}.`);
  }

  /** Waits until the explorer stands still, and rests in the shade if needed. */
  private async untilStill(): Promise<OnSurface> {
    let isResting = false;
    for (;;) {
      const now = await this.look();
      const isStill = now.walker.standingOn !== null && now.walker.vx === 0 && !now.isBusy;
      isResting = now.place === 'safe' && now.comfort < (isResting ? 0.99 : NEEDS_REST);
      if (isStill && !isResting) return now;
      if (isStill) {
        this.statistics.rests++;
        await wait(0.5);
      }
    }
  }

  private async look(): Promise<OnSurface> {
    const now = await lookAround(this.page);
    const { statistics } = this;
    if (now.comfort < statistics.lowestComfort) statistics.lowestComfort = now.comfort;
    // The meter stays empty until the ship has picked the robot up. That is one rescue.
    if (now.comfort === 0 && this.comfort > 0) statistics.rescues++;
    this.comfort = now.comfort;
    return now;
  }

  private async walkTo(fromX: number, toX: number): Promise<void> {
    const direction = toX > fromX ? 1 : -1;
    await this.hold(direction);
    for (;;) {
      const { walker, isBusy, comfort } = await this.look();
      // Let go early enough to glide to the right spot.
      const glide = walker.vx ** 2 / (2 * this.braking);
      const isThere = (toX - walker.x) * direction <= glide;
      const wantsRest = comfort < NEEDS_REST && this.isMiddleOfShelter(walker.x + glide * direction);
      if (isBusy || isThere || wantsRest || walker.standingOn === null) break;
    }
    await this.letGo();
  }

  private isMiddleOfShelter(x: number): boolean {
    return this.planet.layout.shelters.some(({ from, to }) => Math.abs(x - (from + to) / 2) < 25);
  }

  private async jump({ direction, runUp = 0, hold = 0, brake }: Move): Promise<void> {
    this.statistics.jumps++;
    await this.hold(direction);
    await this.pass(runUp);
    await this.page.keyboard.down('Space');
    this.down.add('Space');
    const from = performance.now();
    for (;;) {
      const { walker } = await this.look();
      const ticks = (performance.now() - from) / 1000 / SECONDS_PER_TICK;
      if (ticks >= hold || (walker.standingOn !== null && ticks > 8)) break;
    }
    await this.letGoOfDirection();
    if (brake) {
      await this.hold(direction === 1 ? -1 : 1);
      while ((await this.look()).walker.vx * direction > 40);
      await this.letGoOfDirection();
    }
    // The robot always jumps as high as it can, so it holds the key until the top.
    while ((await this.look()).walker.vy < 0);
    await this.letGo();
  }

  /** Lets some of the game's time steps go by. */
  private async pass(ticks: number): Promise<void> {
    const until = performance.now() + ticks * SECONDS_PER_TICK * 1000;
    while (performance.now() < until) await this.look();
  }

  private async hold(direction: -1 | 1): Promise<void> {
    const key = direction === 1 ? 'KeyD' : 'KeyA';
    await this.page.keyboard.down(key);
    this.down.add(key);
  }

  private async letGoOfDirection(): Promise<void> {
    for (const key of ['KeyA', 'KeyD'] as const) {
      if (this.down.delete(key)) await this.page.keyboard.up(key);
    }
  }

  private async letGo(): Promise<void> {
    for (const key of this.down) await this.page.keyboard.up(key);
    this.down.clear();
  }
}
