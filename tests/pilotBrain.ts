import { ENERGY, PULSE } from '../src/config/adventureTuning';
import { COMET, FLIGHT, FLIGHT_FLARE, JELLY, ROCKS } from '../src/config/flightTuning';
import { pushAt, rockAt } from '../src/logic/flight/course';
import type { FlightKeys, FlightRun } from '../src/logic/flight/flightRun';
import type { Rock } from '../src/logic/flight/rockField';
import { gapTo } from '../src/logic/flight/shipShape';
import type { Point } from '../src/logic/lens';

/**
 * The brain of a robot pilot. It only knows what a player can see on the screen.
 *
 * Several times a second it draws a small map of the next moments: how bad would
 * it be to be at this height, at that time? Then it looks for the cheapest way
 * through the map, from the last moment back to the first. It answers with keys,
 * a little late, like a person.
 *
 * The same brain flies the quick simulation in pilot.ts and the real game in
 * tools/playtest.
 */

/** One step of the map. A key is held for at least this long. */
const STEP = 0.05;
/** It thinks every other step. */
const STEPS_PER_THOUGHT = 2;
/** The ship moves this far in one step while a key is held. */
const ROW = FLIGHT.steerSpeed * STEP;
/** The ship follows the keys this many seconds late. */
const LAG = 1 / FLIGHT.response;
/** It likes to keep more room than it needs, because no plan is ever perfect. */
const COMFORT = 34;
/** It wants a comet to be this many seconds away, before and after. */
const COMET_COMFORT = 0.12;

/** How bad it is to spend one step of time in a place. */
const COST = { hit: 400, reality: 45, pulse: 30, tight: 0.12, steering: 0.5, offCenter: 0.004, shard: -90 } as const;

type Threat = { kind: 'rock'; rock: Rock } | { kind: 'comet' | 'jelly' | 'flare' };

export interface PilotRules {
  /** False: it never uses the pulse and never Reality View. */
  usesTools?: boolean;
  /** Seconds between seeing something and pressing a key. */
  reaction?: number;
  /** It plans this many seconds ahead. */
  sight?: number;
  /** Makes it dream sometimes, and then its fingers just stay where they are. From 0 to 1. */
  dreams?: { share: number; random: () => number };
  /** Where it likes to be in the picture. Farther to the right is faster. */
  place?: number;
}

/** The first bad thing on the way that it has chosen. */
interface Danger {
  threat: Threat;
  /** Seconds until it happens. */
  hitsIn: number;
}

type UpDown = FlightKeys['upDown'];

const NO_KEYS: FlightKeys = { across: 0, upDown: 0, pulse: false, isHonest: false };

export class PilotBrain {
  private keys = NO_KEYS;
  private untilThought = 0;
  /** Decisions that are still on their way from the eyes to the fingers. */
  private nerves: { keys: FlightKeys; in: number }[] = [];
  private readonly dreams: PilotRules['dreams'];
  private readonly usesTools: boolean;
  private readonly reaction: number;
  private readonly steps: number;
  private readonly place: number;

  constructor(
    private readonly run: FlightRun,
    { usesTools = true, reaction = 0.16, sight = 2.4, dreams, place = FLIGHT.startX }: PilotRules = {},
  ) {
    this.place = place;
    this.dreams = dreams;
    this.usesTools = usesTools;
    this.reaction = reaction;
    this.steps = Math.round(sight / STEP);
  }

  /** Give it the seconds that have passed, and it answers with the next keys. */
  think(seconds: number): FlightKeys {
    this.keys = { ...this.keys, pulse: false };
    for (const thought of this.nerves) thought.in -= seconds;
    while (this.nerves[0]?.in <= 0) this.keys = this.nerves.shift()!.keys;
    this.untilThought -= seconds;
    if (this.untilThought <= 0) {
      this.untilThought += STEP * STEPS_PER_THOUGHT;
      const isDreaming = this.dreams && this.dreams.random() < this.dreams.share;
      if (!isDreaming) this.decide();
    }
    return this.keys;
  }

  private decide(): void {
    const { ship } = this.run;
    const rocks = this.rocksAhead();
    const { moves, danger } = this.findWay(rocks);
    const across = ship.x > this.place + 25 ? -1 : ship.x < this.place - 25 ? 1 : 0;
    const tools = this.chooseTool(rocks, this.lookRightAhead(rocks) ?? danger);
    moves.slice(0, STEPS_PER_THOUGHT).forEach((upDown, i) => {
      const pulse = tools.pulse && i === 0;
      this.nerves.push({ keys: { across, upDown, pulse, isHonest: tools.isHonest }, in: this.reaction + i * STEP });
    });
  }

  private chooseTool(rocks: readonly Rock[], danger?: Danger): { pulse: boolean; isHonest: boolean } {
    const stayHonest = { pulse: false, isHonest: this.keys.isHonest && this.isInsideARock(rocks) };
    if (!this.usesTools || !danger || danger.threat.kind === 'flare') return stayHonest;
    const { threat, hitsIn } = danger;
    if (!stayHonest.isHonest && this.canPulse(threat) && hitsIn < this.reaction + 0.45) return { pulse: true, isHonest: false };
    return hitsIn < this.reaction + 0.16 ? { pulse: false, isHonest: true } : stayHonest;
  }

  /** What happens before a new key can change anything? It is too late to steer, but not for a tool. */
  private lookRightAhead(rocks: readonly Rock[]): Danger | undefined {
    const { distance, speed } = this.run;
    const ship = { ...this.run.ship };
    for (let t = STEP; t <= this.reaction + LAG; t += STEP) {
      ship.vy += (this.pressedIn(t) * FLIGHT.steerSpeed - ship.vy) * (1 - Math.exp(-FLIGHT.response * STEP));
      ship.y += (ship.vy + this.pushIn(t)) * STEP;
      const { threat } = this.lookAround(t, distance + speed * t, ship, rocks);
      if (threat) return { threat, hitsIn: t };
    }
    return undefined;
  }

  /** A pulse helps against small rocks and jellies, if there is enough energy. */
  private canPulse(threat: Threat): boolean {
    const { vitals, sincePulse } = this.run;
    const isReady = vitals.energy >= ENERGY.pulse && sincePulse > PULSE.pauseSeconds + this.reaction;
    return isReady && (threat.kind === 'jelly' || (threat.kind === 'rock' && threat.rock.plan.size === 'small'));
  }

  /**
   * The cheapest way through the next moments. Without a key the ship glides to
   * a stop, so the map is about where it would stop. That point moves exactly
   * one row per step. What the streams do to the ship is added on top.
   */
  private findWay(rocks: readonly Rock[]): { moves: UpDown[]; danger?: Danger } {
    const { top, bottom } = FLIGHT.room;
    const start = this.stopPointAfter(this.reaction);
    const [first, last] = [Math.ceil((top - start) / ROW), Math.floor((bottom - start) / ROW)];
    const heights = Array.from({ length: last - first + 1 }, (_, row) => start + (first + row) * ROW);
    const plan: { best: UpDown[]; threats: (Threat | undefined)[] }[] = [];
    const carried = this.carriedBy();
    let later = heights.map(() => 0);
    for (let step = this.steps; step >= 1; step--) {
      const places = heights.map((y) => this.judge(this.timeOf(step), this.inside(y + carried[step]), rocks));
      const total = places.map(({ cost }, row) => cost + later[row]);
      const best = heights.map((_, row): UpDown => {
        const costOf = (move: UpDown): number => (total[row + move] ?? Infinity) + Math.abs(move) * COST.steering;
        return ([0, -1, 1] as const).reduce((a, b) => (costOf(b) < costOf(a) ? b : a));
      });
      later = best.map((move, row) => total[row + move] + Math.abs(move) * COST.steering);
      plan.unshift({ best, threats: places.map(({ threat }) => threat) });
    }
    return this.follow(plan, -first);
  }

  /** Walks through the finished map from the first moment to the last. */
  private follow(
    plan: readonly { best: UpDown[]; threats: (Threat | undefined)[] }[],
    startRow: number,
  ): { moves: UpDown[]; danger?: Danger } {
    const moves: UpDown[] = [];
    let row = Math.min(plan[0].best.length - 1, Math.max(0, startRow));
    let danger: Danger | undefined;
    plan.forEach(({ best, threats }, i) => {
      moves.push(best[row]);
      row += best[row];
      const threat = threats[row];
      if (threat && !danger) danger = { threat, hitsIn: this.timeOf(i + 1) };
    });
    return { moves, danger };
  }

  /** When the ship gets to where this step of the map sends it. In seconds from now. */
  private timeOf(step: number): number {
    return this.reaction + step * STEP + LAG;
  }

  /** Keys that are on their way cannot be changed any more. Where would the ship stop after them? */
  private stopPointAfter(seconds: number): number {
    const { ship } = this.run;
    let y = ship.y + ship.vy / FLIGHT.response;
    for (let t = STEP / 2; t < seconds; t += STEP) y += this.pressedIn(t) * ROW;
    return this.inside(y);
  }

  private inside(y: number): number {
    return Math.min(FLIGHT.room.bottom, Math.max(FLIGHT.room.top, y));
  }

  /** How fast a stream will push the ship in a moment. */
  private pushIn(t: number): number {
    const { course, ship, distance, speed } = this.run;
    return pushAt(course.streams, distance + ship.x + speed * t);
  }

  /** How far the streams will have carried the ship at each step of the map. */
  private carriedBy(): number[] {
    const far: number[] = [];
    let y = 0;
    let t = 0;
    for (let step = 0; step <= this.steps; step++) {
      for (; t < this.timeOf(step); t += STEP) y += this.pushIn(t) * STEP;
      far.push(y);
    }
    return far;
  }

  /** Which way the fingers press in a moment. */
  private pressedIn(t: number): UpDown {
    const arrived = this.nerves.filter((thought) => thought.in <= t).pop();
    return (arrived?.keys ?? this.keys).upDown;
  }

  /** How bad would it be to be here at that time? */
  private judge(t: number, y: number, rocks: readonly Rock[]): { cost: number; threat?: Threat } {
    const { distance, speed, ship } = this.run;
    const way = distance + speed * t;
    const { threat, room } = this.lookAround(t, way, { x: ship.x, y }, rocks);
    let cost = Math.abs(y - 360) * COST.offCenter;
    if (threat) cost += this.priceOf(threat);
    else if (room < COMFORT) cost += (COMFORT - room) * COST.tight;
    if (this.isAtNewShard(way, { x: ship.x, y })) cost += COST.shard;
    return { cost, threat };
  }

  private priceOf(threat: Threat): number {
    if (!this.usesTools || threat.kind === 'flare') return COST.hit;
    if (this.canPulse(threat)) return COST.pulse;
    return this.run.vitals.energy > 20 ? COST.reality : COST.hit;
  }

  /** What is close to the ship at one moment in the future. */
  private lookAround(t: number, way: number, ship: Point, rocks: readonly Rock[]): { threat?: Threat; room: number } {
    const { comets, jellies, speed } = this.run;
    let room = Infinity;
    const here = { x: ship.x + way, y: ship.y };
    for (const rock of rocks) {
      const { plan, push } = rock;
      if (Math.abs(plan.x - here.x) > plan.radius + 60) continue;
      const { x, y } = rockAt(plan, way);
      const gap = gapTo(here, x + push.x, y + push.y, plan.radius * ROCKS.hitShare);
      if (gap < 3) return { threat: { kind: 'rock', rock }, room };
      room = Math.min(room, gap);
    }
    for (const { x, y, age, hasStarted } of comets.flying) {
      if (age < COMET.aimSeconds || x < ship.x - 60) continue;
      const startsIn = hasStarted ? 0 : COMET.warningSeconds - age;
      const then = x - COMET.speed * Math.max(0, t - startsIn);
      const isClose = Math.abs(then - ship.x) < COMET.speed * COMET_COMFORT;
      // Better to leave the dashed line at once.
      const gap = gapTo(ship, ship.x, y, COMET.radius);
      if (isClose && gap < 4) return { threat: { kind: 'comet' }, room };
      if (then > ship.x) room = Math.min(room, gap);
    }
    for (const { x, y, isHappy } of jellies.swimming) {
      if (isHappy) continue;
      const pull = Math.min(Math.abs(ship.y - y), JELLY.followSpeed * t) * Math.sign(ship.y - y);
      const gap = gapTo(ship, x - speed * (1 - JELLY.swimsAlong) * t, y + pull, JELLY.radius);
      if (gap < 4) return { threat: { kind: 'jelly' }, room };
      room = Math.min(room, gap);
    }
    return this.isBurningAt(t, way, ship, rocks) ? { threat: { kind: 'flare' }, room } : { room };
  }

  /** It goes into the shade early and stays a bit longer, because it has seen flares before. */
  private isBurningAt(t: number, way: number, ship: Point, rocks: readonly Rock[]): boolean {
    const { stage, left } = this.run.flares;
    if (stage === 'quiet') return false;
    const startsIn = stage === 'warning' ? left : 0;
    const endsIn = stage === 'warning' ? left + FLIGHT_FLARE.hereSeconds : left;
    if (t < startsIn - 0.6 || t > endsIn + 0.15) return false;
    return !rocks.some(({ plan }) => {
      const { x, y } = rockAt(plan, way);
      const isAhead = plan.size === 'giant' && x > way + ship.x;
      return isAhead && Math.abs(y - ship.y) < plan.radius * FLIGHT_FLARE.shadeShare - 20;
    });
  }

  /** Whole rocks on the screen that are not behind the ship yet. */
  private rocksAhead(): readonly Rock[] {
    const { rocks, distance, ship } = this.run;
    return rocks.near.filter(
      ({ x, plan, isBroken }) => !isBroken && x + plan.radius > distance + ship.x - 60 && x - plan.radius < distance + 1280,
    );
  }

  private isInsideARock(rocks: readonly Rock[]): boolean {
    const { ship, distance } = this.run;
    const here = { x: ship.x + distance, y: ship.y };
    return rocks.some(({ x, y, plan }) => gapTo(here, x, y, plan.radius) < 14);
  }

  private isAtNewShard(way: number, ship: Point): boolean {
    const { course, shardsTaken, distance } = this.run;
    return course.shards.some(({ x, y }, index) => {
      const isSeen = x < distance + 1280 && !shardsTaken.has(index);
      return isSeen && Math.hypot(x - ship.x - way, y - ship.y) < FLIGHT.shardReach - 12;
    });
  }
}
