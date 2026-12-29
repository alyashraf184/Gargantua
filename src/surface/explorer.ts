import { GRIP, MOVE } from '../config/tuning';
import type { Planet } from '../data/types';
import type { Keys } from '../input/keys';
import type { AdventureRun } from '../logic/adventure/adventureRun';
import { FixedClock } from '../logic/fixedClock';
import { relativeGravity } from '../logic/gravity';
import type { Terrain } from '../logic/terrain';
import {
  createBody,
  createWalker,
  stepWalker,
  type Walker,
  type WalkerBody,
} from '../logic/walker';

/** What happened to the explorer during one frame. */
export interface ExplorerNews {
  jumped: boolean;
  /** Falling speed at touchdown, or 0. */
  landingSpeed: number;
  /** How fast the explorer went into the water or out of it, or 0. */
  splash: number;
}

/** Connects the keyboard to the movement logic, one frame at a time. */
export class Explorer {
  readonly walker: Walker;
  readonly body: WalkerBody;
  /** Compared with Earth. */
  readonly gravity: number;
  private readonly clock = new FixedClock(MOVE.ticksPerSecond);
  private before: { x: number; y: number };

  /** @param run everything dangerous here. It moves in step with the explorer. */
  constructor(
    planet: Planet,
    private readonly terrain: Terrain,
    private readonly run?: AdventureRun,
  ) {
    this.gravity = relativeGravity(planet.massEarths.value, planet.radiusEarths.value);
    this.body = createBody(this.gravity, GRIP[planet.terrain]);
    this.walker = createWalker(terrain, planet.layout.shipX);
    this.before = { x: this.walker.x, y: this.walker.y };
  }

  /** Where to draw the explorer: smoothly in between two logic ticks. */
  get drawX(): number {
    return this.before.x + (this.walker.x - this.before.x) * this.clock.blend;
  }

  get drawY(): number {
    return this.before.y + (this.walker.y - this.before.y) * this.clock.blend;
  }

  /** True while the water carries the body. */
  get isSwimming(): boolean {
    return this.terrain.isDeep(this.walker.y);
  }

  /** True while the thick air of a sky without ground carries the body. */
  get isFlying(): boolean {
    return this.terrain.sky !== undefined && this.walker.standingOn === null;
  }

  /** @param isHonest true while Reality View is on */
  update(seconds: number, keys: Keys, isHonest: boolean): ExplorerNews {
    const { walker, body, terrain, run, clock } = this;
    const news: ExplorerNews = { jumped: false, landingSpeed: 0, splash: 0 };
    const direction = keys.steer('left', 'right');
    const ticks = clock.advance(seconds);
    for (let i = 0; i < ticks; i++) {
      this.before = { x: walker.x, y: walker.y };
      const wasSwimming = this.isSwimming;
      const input = {
        direction,
        jump: keys.takePress('jump'),
        holdsJump: keys.isDown('jump'),
        dives: keys.isDown('down'),
      };
      const events = run
        ? run.tick(walker, { ...input, isHonest, pulse: keys.takePress('pulse') }, body, clock.tick)
        : stepWalker(walker, input, body, terrain, clock.tick);
      news.jumped ||= events.jumped;
      news.landingSpeed = Math.max(news.landingSpeed, events.landingSpeed);
      if (this.isSwimming !== wasSwimming) news.splash = Math.max(news.splash, Math.abs(walker.vy));
    }
    return news;
  }

  /** Put the explorer somewhere else, standing still. Without a height, that is on the ground. */
  returnTo(x: number, y?: number): void {
    Object.assign(this.walker, createWalker(this.terrain, x));
    if (y !== undefined && y < this.walker.y) Object.assign(this.walker, { y, standingOn: null });
    this.before = { x: this.walker.x, y: this.walker.y };
  }
}
