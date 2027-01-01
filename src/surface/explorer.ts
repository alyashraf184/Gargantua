import { GRIP, MOVE } from '../config/tuning';
import type { Planet } from '../data/types';
import type { Keys } from '../input/keys';
import type { AdventureRun } from '../logic/adventure/adventureRun';
import { FixedClock } from '../logic/fixedClock';
import { LightRides } from '../logic/lightRides';
import { relativeGravity } from '../logic/gravity';
import { spotOn } from '../logic/lightCurves';
import type { Terrain } from '../logic/terrain';
import {
  createBody,
  createWalker,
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
  /** A golden path has just caught the explorer. */
  hasBoarded: boolean;
}

/** A golden path catches somebody from a bit away. The picture shows that as one soft movement. */
const PULL_FADES = 9;

/** Connects the keyboard to the movement logic, one frame at a time. */
export class Explorer {
  readonly walker: Walker;
  readonly body: WalkerBody;
  /** Compared with Earth. */
  readonly gravity: number;
  /** The golden paths of Reality View. */
  readonly rides: LightRides;
  private readonly clock = new FixedClock(MOVE.ticksPerSecond);
  private before: { x: number; y: number };
  /** How far the picture is still away from where the body already is. */
  private pull = { x: 0, y: 0 };

  /** @param run everything dangerous here. It moves in step with the explorer. */
  constructor(
    planet: Planet,
    private readonly terrain: Terrain,
    private readonly run?: AdventureRun,
  ) {
    this.gravity = relativeGravity(planet.massEarths.value, planet.radiusEarths.value);
    this.body = createBody(this.gravity, GRIP[planet.terrain]);
    this.walker = createWalker(terrain, planet.layout.shipX);
    const paths = planet.layout.lightPaths ?? [];
    this.rides = run?.rides ?? new LightRides(paths.filter(({ needsDream }) => !needsDream));
    this.before = { x: this.walker.x, y: this.walker.y };
  }

  /** Where to draw the explorer: smoothly in between two logic ticks. */
  get drawX(): number {
    return this.before.x + (this.walker.x - this.before.x) * this.clock.blend + this.pull.x;
  }

  get drawY(): number {
    return this.before.y + (this.walker.y - this.before.y) * this.clock.blend + this.pull.y;
  }

  /** True while the water carries the body. */
  get isSwimming(): boolean {
    return this.terrain.isDeep(this.walker.y);
  }

  /** True while the thick air of a sky without ground carries the body. */
  get isFlying(): boolean {
    return this.terrain.sky !== undefined && this.walker.standingOn === null;
  }

  /** True while a golden path carries the body. */
  get isGliding(): boolean {
    return this.rides.isRiding;
  }

  /** @param isHonest true while Reality View is on */
  update(seconds: number, keys: Pick<Keys, 'steer' | 'takePress' | 'isDown'>, isHonest: boolean): ExplorerNews {
    const { walker, body, terrain, run, rides, clock } = this;
    const news: ExplorerNews = { jumped: false, landingSpeed: 0, splash: 0, hasBoarded: false };
    const fade = Math.exp(-PULL_FADES * seconds);
    this.pull = { x: this.pull.x * fade, y: this.pull.y * fade };
    const direction = keys.steer('left', 'right');
    const ticks = clock.advance(seconds);
    for (let i = 0; i < ticks; i++) {
      this.before = { x: walker.x, y: walker.y };
      const wasSwimming = this.isSwimming;
      const wasGliding = this.isGliding;
      const input = {
        direction,
        jump: keys.takePress('jump'),
        holdsJump: keys.isDown('jump'),
        dives: keys.isDown('down'),
      };
      const events = run
        ? run.tick(walker, { ...input, isHonest, pulse: keys.takePress('pulse') }, body, clock.tick)
        : rides.step(walker, input, body, terrain, clock.tick, isHonest);
      news.jumped ||= events.jumped;
      news.landingSpeed = Math.max(news.landingSpeed, events.landingSpeed);
      if (this.isSwimming !== wasSwimming) news.splash = Math.max(news.splash, Math.abs(walker.vy));
      if (this.isGliding && !wasGliding) this.board(news);
    }
    return news;
  }

  private board(news: ExplorerNews): void {
    const { walker, before, rides } = this;
    const { place } = rides;
    news.hasBoarded = true;
    if (!place) return;
    const spot = spotOn(place.curve, place.distance);
    this.pull = { x: this.pull.x + before.x - spot.x, y: this.pull.y + before.y - spot.y };
    Object.assign(walker, { x: spot.x, y: spot.y });
    this.before = { x: spot.x, y: spot.y };
  }

  /** A few soft steps to a seat right here. The picture glides there, and the body is there at once. */
  sitAt(x: number): void {
    const { walker } = this;
    const y = this.terrain.groundY(x);
    this.pull = { x: this.pull.x + walker.x - x, y: this.pull.y + walker.y - y };
    Object.assign(walker, { x, y, vx: 0, facing: 1 });
    this.before = { x, y };
  }

  /** Put the explorer somewhere else, standing still. Without a height, that is on the ground. */
  returnTo(x: number, y?: number): void {
    this.rides.letGo();
    this.pull = { x: 0, y: 0 };
    Object.assign(this.walker, createWalker(this.terrain, x));
    if (y !== undefined && y < this.walker.y) Object.assign(this.walker, { y, standingOn: null });
    this.before = { x: this.walker.x, y: this.walker.y };
  }
}
