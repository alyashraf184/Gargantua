import { BODY, JET, RIDE, SEED } from '../../config/adventureTuning';
import { stopAtCeilings, stopAtSides } from '../collisions';
import type { Terrain } from '../terrain';
import { throwUp, type Walker, type WalkerBody, type WalkerEvents, type WalkerInput } from '../walker';
import type { Creature } from './creature';
import type { AdventureEvent } from './events';
import { Moth } from './moth';
import { Wishling } from './wishling';

/** So many flights without touching the ground in between earn a shard. */
const PRIZE_AT = 2;

/**
 * What a pulse is good for, besides being safe. The seeds of a wishling hang in the air, and
 * whoever catches one floats away with it. And where moths are dizzy, one of them wakes up below
 * you and carries you. Whoever goes from one to the next without touching the ground wins a prize.
 */
export class Toys {
  /** Flights since the boots last touched the ground. */
  chain = 0;
  /** True as soon as somebody has found out how it works. */
  private isKnown = false;
  private moth: Moth | undefined;
  private rideLeft = 0;
  /** Seconds since a seed was caught, or undefined without one. */
  private seedAge: number | undefined;
  /** Seconds until the hands are free for the next one. */
  private handsBusyFor = 0;

  constructor(
    private readonly creatures: readonly Creature[],
    private readonly terrain: Terrain,
    private readonly tell: (event: AdventureEvent) => void,
    /** Not every moth is strong enough for somebody in a heavy suit. */
    private readonly hasStrongMoths: boolean,
  ) {}

  /** Somebody else does the flying. */
  get isRiding(): boolean {
    return this.moth !== undefined;
  }

  /** True while the explorer hangs on a seed. */
  get isFloating(): boolean {
    return this.seedAge !== undefined;
  }

  /** How long the seed will still carry, from 1 to 0. */
  get seedLeft(): number {
    return this.seedAge === undefined ? 0 : Math.max(0, 1 - this.seedAge / SEED.seconds);
  }

  /** Should an arrow show that this creature is worth a jump? */
  invites(creature: Creature): boolean {
    const isToy = creature instanceof Wishling || (this.hasStrongMoths && creature instanceof Moth);
    return !this.isKnown && isToy && creature.stunnedFor > 0;
  }

  /** Is there a seed right here that somebody in the air could catch? */
  hasSeedAt({ x, y }: { x: number; y: number }): boolean {
    return this.creatures.some((it) => it instanceof Wishling && it.hasSeedsInTheAir && isInSeeds(it, this.terrain, x, y));
  }

  /**
   * Hanging on a seed is like falling very slowly. So the usual rules for walls, ground and
   * platforms go on, and only the speed is different. Call it before the explorer moves.
   */
  float(walker: Walker, input: WalkerInput, body: WalkerBody, seconds: number): void {
    this.handsBusyFor = Math.max(0, this.handsBusyFor - seconds);
    if (this.seedAge === undefined) return;
    this.seedAge += seconds;
    // Another jump lets go of it, with a last small hop.
    if (input.jump && this.seedAge > SEED.holdsFor) {
      throwUp(walker, SEED.hopSpeed);
      this.seedAge = undefined;
      this.handsBusyFor = SEED.nextAfter;
      return;
    }
    const isOver = this.seedAge >= SEED.seconds || walker.standingOn !== null || this.terrain.carries(walker) || input.dives === true;
    if (isOver) {
      this.seedAge = undefined;
      return;
    }
    const isRising = this.seedAge < SEED.risesFor && walker.y > JET.ceiling;
    const change = SEED.power * seconds;
    // The walker adds the pull of the planet in every tick. So we take it away here.
    walker.vy = toward(walker.vy, isRising ? -SEED.up : SEED.sinks, change * 2) - body.gravity * seconds;
    walker.vx = toward(walker.vx, input.direction === 0 ? walker.facing * SEED.drifts : input.direction * SEED.across, change);
  }

  /** The moth does the work, so nobody walks or falls. Call it only during a ride. */
  carry(walker: Walker, input: WalkerInput, seconds: number): WalkerEvents {
    const { moth, terrain } = this;
    this.rideLeft -= seconds;
    if (input.jump) {
      throwUp(walker, RIDE.hopSpeed);
      this.letGo();
      return { jumped: true, landingSpeed: 0 };
    }
    if (input.direction !== 0) walker.facing = input.direction;
    // It gets tired at the end, and sinks a little. That is the sign to jump.
    const climb = this.rideLeft > RIDE.tiredSeconds ? -RIDE.up : RIDE.sinks;
    const change = RIDE.power * seconds;
    walker.vx = toward(walker.vx, walker.facing * RIDE.across, change);
    walker.vy = toward(walker.vy, climb, change);
    const fromY = walker.y;
    walker.x += walker.vx * seconds;
    stopAtSides(walker, terrain);
    walker.y = Math.max(JET.ceiling, walker.y + walker.vy * seconds);
    stopAtCeilings(walker, terrain, fromY);
    walker.y = Math.min(walker.y, terrain.floorY(walker.x) - RIDE.aboveGround);
    moth?.carryTo(walker.x, walker.y + RIDE.sitsAbove, walker.facing);
    if (this.rideLeft <= 0) this.letGo();
    return { jumped: false, landingSpeed: 0 };
  }

  /**
   * Call after every tick of the explorer. In Reality View there are no creatures to play with.
   *
   * @param wantsSeed true in the tick in which the jump key was pressed
   */
  step(walker: Walker, wantsSeed: boolean, isHonest: boolean): void {
    if (this.isRiding || this.isFloating) {
      if (isHonest) this.letGo();
      return;
    }
    if (walker.standingOn !== null || this.terrain.carries(walker)) {
      this.chain = 0;
      return;
    }
    if (isHonest) return;
    // Nobody is carried away by accident. You have to reach for a seed.
    if (wantsSeed && walker.coyote === 0 && this.handsBusyFor === 0 && this.hasSeedAt(walker)) {
      this.seedAge = 0;
      // From here on, it does not matter whether the key is still held.
      walker.jumpedFrom = -Infinity;
      this.link(walker, 'float');
      return;
    }
    if (!this.hasStrongMoths || walker.vy <= 0) return;
    const moth = this.creatures.find((it): it is Moth => it instanceof Moth && it.stunnedFor > 0 && isLandingOn(it, walker));
    if (moth) this.mount(moth, walker);
  }

  /** The flight is over, wherever that is. The moth flies home, and the seed goes on alone. */
  letGo(): void {
    this.moth?.letGo();
    this.moth = undefined;
    this.seedAge = undefined;
  }

  /** The creatures go home by themselves. */
  reset(): void {
    this.moth = undefined;
    this.seedAge = undefined;
    this.handsBusyFor = 0;
    this.chain = 0;
  }

  private mount(moth: Moth, walker: Walker): void {
    moth.carryTo(walker.x, walker.y + RIDE.sitsAbove, walker.facing);
    this.moth = moth;
    this.rideLeft = RIDE.seconds;
    walker.vy = 0;
    this.link(walker, 'ride');
  }

  private link({ x, y }: Walker, what: 'float' | 'ride'): void {
    this.isKnown = true;
    this.chain++;
    this.tell({ kind: 'toy', what, chain: this.chain, x, y });
    if (this.chain === PRIZE_AT) this.tell({ kind: 'toy', what: 'prize', chain: this.chain, x, y });
  }
}

const toward = (now: number, goal: number, change: number): number =>
  now < goal ? Math.min(goal, now + change) : Math.max(goal, now - change);

/** The seeds rise above a wishling like the water of a slow fountain. */
function isInSeeds(wishling: Wishling, terrain: Terrain, x: number, y: number): boolean {
  const above = terrain.groundY(wishling.x) - y;
  return Math.abs(x - wishling.x) < SEED.reach && above > SEED.lowest && above < SEED.highest;
}

/** Do the falling boots touch the upper side of this creature? */
function isLandingOn(creature: Creature, { x, y }: Walker): boolean {
  const depth = y - (creature.y - creature.size * 0.8);
  return Math.abs(x - creature.x) <= RIDE.reach && depth >= 0 && depth <= BODY.height * 0.55;
}
