import { GRIP, MOVE } from '../config/tuning';
import type { Planet } from '../data/types';
import type { Keys } from '../input/keys';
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
}

/** Connects the keyboard to the movement logic, one frame at a time. */
export class Explorer {
  readonly walker: Walker;
  readonly body: WalkerBody;
  /** Compared with Earth. */
  readonly gravity: number;
  private readonly clock = new FixedClock(MOVE.ticksPerSecond);
  private before: { x: number; y: number };

  constructor(
    planet: Planet,
    private readonly terrain: Terrain,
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

  update(seconds: number, keys: Keys): ExplorerNews {
    const news: ExplorerNews = { jumped: false, landingSpeed: 0 };
    const direction = (Number(keys.isDown('right')) - Number(keys.isDown('left'))) as -1 | 0 | 1;
    const ticks = this.clock.advance(seconds);
    for (let i = 0; i < ticks; i++) {
      this.before = { x: this.walker.x, y: this.walker.y };
      const events = stepWalker(
        this.walker,
        { direction, jump: keys.takePress('jump'), holdsJump: keys.isDown('jump') },
        this.body,
        this.terrain,
        this.clock.tick,
      );
      news.jumped ||= events.jumped;
      news.landingSpeed = Math.max(news.landingSpeed, events.landingSpeed);
    }
    return news;
  }

  /** Put the explorer back next to the ship, standing still. */
  returnTo(x: number): void {
    Object.assign(this.walker, createWalker(this.terrain, x));
    this.before = { x: this.walker.x, y: this.walker.y };
  }
}
