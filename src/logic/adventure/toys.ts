import { BODY, JET, RIDE, TRAMPOLINE } from '../../config/adventureTuning';
import { stopAtCeilings, stopAtSides } from '../collisions';
import type { Terrain } from '../terrain';
import { throwUp, type Walker, type WalkerBody, type WalkerEvents, type WalkerInput } from '../walker';
import { Crawler } from './crawler';
import type { Creature } from './creature';
import type { AdventureEvent } from './events';
import { Moth } from './moth';

/**
 * What you can do with a creature that only sees stars: jump on it! A crawler is a
 * trampoline, and a moth wakes up below you and carries you away. Whoever goes from
 * one to the next without touching the ground makes a chain.
 */
export class Toys {
  /** Bounces and rides since the boots last touched the ground. */
  chain = 0;
  /** True as soon as somebody has found out how it works. */
  private isKnown = false;
  private moth: Moth | undefined;
  private rideLeft = 0;

  constructor(
    private readonly creatures: readonly Creature[],
    private readonly terrain: Terrain,
    private readonly tell: (event: AdventureEvent) => void,
  ) {}

  get isRiding(): boolean {
    return this.moth !== undefined;
  }

  /** Should an arrow show that this creature is worth a jump? */
  invites(creature: Creature): boolean {
    return !this.isKnown && creature.stunnedFor > 0;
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

  /** Call after every tick of the explorer. In Reality View there are no creatures to play with. */
  step(walker: Walker, body: WalkerBody, isHonest: boolean): void {
    if (this.isRiding) {
      if (isHonest) this.letGo();
      return;
    }
    if (walker.standingOn !== null || this.terrain.carries(walker)) {
      this.chain = 0;
      return;
    }
    if (isHonest || walker.vy <= 0) return;
    const toy = this.creatures.find((it) => it.stunnedFor > 0 && isLandingOn(it, walker));
    if (toy instanceof Crawler) this.bounce(toy, walker, body);
    else if (toy instanceof Moth) this.mount(toy, walker);
  }

  /** The ride is over, wherever that is. The moth flies home. */
  letGo(): void {
    this.moth?.letGo();
    this.moth = undefined;
  }

  /** The creatures go home by themselves. */
  reset(): void {
    this.moth = undefined;
    this.chain = 0;
  }

  private bounce(crawler: Crawler, walker: Walker, body: WalkerBody): void {
    const { lowest, higher, highest, slips, slipsMore, slipsMost } = TRAMPOLINE;
    const wanted = Math.min(highest, lowest + higher * this.chain);
    // Nobody is thrown out of the top of the picture.
    const height = Math.max(BODY.height, Math.min(wanted, walker.y - JET.ceiling));
    throwUp(walker, Math.sqrt(2 * body.gravity * height));
    // Like wet soap: it slips away to the other side. So every bounce needs a new aim.
    const away = walker.x < crawler.middle ? 1 : -1;
    crawler.bounce(away * Math.min(slipsMost, slips + slipsMore * this.chain));
    this.link(walker, 'bounce');
  }

  private mount(moth: Moth, walker: Walker): void {
    moth.carryTo(walker.x, walker.y + RIDE.sitsAbove, walker.facing);
    this.moth = moth;
    this.rideLeft = RIDE.seconds;
    walker.vy = 0;
    this.link(walker, 'ride');
  }

  private link({ x, y }: Walker, what: 'bounce' | 'ride'): void {
    this.isKnown = true;
    this.chain++;
    this.tell({ kind: 'toy', what, chain: this.chain, x, y });
    if (this.chain === TRAMPOLINE.prizeAt) this.tell({ kind: 'toy', what: 'prize', chain: this.chain, x, y });
  }
}

const toward = (now: number, goal: number, change: number): number =>
  now < goal ? Math.min(goal, now + change) : Math.max(goal, now - change);

/** Do the falling boots touch the upper side of this creature? */
function isLandingOn(creature: Creature, { x, y }: Walker): boolean {
  const isLong = creature instanceof Crawler;
  const middle = isLong ? creature.middle : creature.x;
  const reach = isLong ? TRAMPOLINE.reach : RIDE.reach;
  const depth = y - (creature.y - creature.size * 0.8);
  return Math.abs(x - middle) <= reach && depth >= 0 && depth <= TRAMPOLINE.depth;
}
