import { BODY } from '../src/config/adventureTuning';
import { FLY, SWIM } from '../src/config/tuning';
import type { Adventure } from '../src/data/adventure';
import type { Planet } from '../src/data/types';
import type { Walker } from '../src/logic/walker';
import {
  explore, isCloseTo, keyOf, Land, moverOn, needsPerfectTiming, type Gale, type Move, type Spot, type Step,
} from './explorer';

/**
 * Plans how to get from one spot on a planet to another. It uses the robot
 * explorer, which has tried every walk and jump on the whole planet.
 */

/** What to do next: go to a place, or do one move exactly the way it was tried. */
export type Plan =
  | { kind: 'arrived' }
  | { kind: 'walk'; toX: number }
  | SwimPlan
  | { kind: 'move'; move: Move };

export interface SwimPlan {
  kind: 'swim';
  toX: number;
  toY: number;
  /** True if there is something to stand on. */
  lands: boolean;
}

/** Jumping costs extra, so the robot only jumps where a person would. */
const JUMP_COST = 1.2;
/** On the map, every stroke ends with a stop. On a real way, the next one begins right away. */
const STROKE_SHARE = 0.6;
/** In a sky, the real way is one long line without any stops. */
const FLYER_SHARE = 0.3;
/** A jump out of the water is fine if it only takes this many seconds longer than the best one. */
const SLOPPY_LEAP = 1.5;
/** In a sky without ground, the robot looks this many squares ahead for a straight way. */
const FLYER_LOOKS = 40;
/** It keeps this far away from everything that it flies past. */
const FLYER_ROOM = 6;
/** How far around a swimmer the map is searched for a spot. */
const SWIMMER_LOOKS = 120;
/** Geysers and thin ice need some patience, and storms even more. */
const WAIT_COST = 4;
const STORM_COST = 11;
const HEAT_COST = 11;
/** The same for the right moment to jump onto an ice floe. */
const TIDE_COST = 2.5;
/** Every second in icy water counts as much as this many others. */
const COLD_COST = 5;
/** Walking over an edge higher than this is a fall. Do that slowly. */
const SMALL_STEP = 14;
/** A jump that only works with perfect timing is the last choice. */
const FRAGILE_COST = 4;

export class Router {
  private readonly perform;
  private steady: Router | undefined;

  constructor(
    readonly land: Land,
    private readonly spots: Map<string, Spot> = explore(land, { checksTiming: true }).spots,
    /** What it costs to wait for a chimney. */
    private readonly heatCost = HEAT_COST,
  ) {
    this.perform = moverOn(land);
  }

  /** The same map, for the time in which all chimneys blow without a break. */
  get whileChimneysBlow(): Router {
    return (this.steady ??= new Router(this.land, this.spots, JUMP_COST));
  }

  /** For every spot: how long it takes to get from there to a goal. */
  costsTo(isGoal: (spot: Spot) => boolean): Map<string, number> {
    const comingFrom = new Map<string, { from: string; cost: number }[]>();
    for (const [from, spot] of this.spots) {
      for (const step of spot.steps) {
        const list = comingFrom.get(step.to) ?? [];
        list.push({ from, cost: this.costOf(step) });
        comingFrom.set(step.to, list);
      }
    }
    const goals = [...this.spots].filter(([, spot]) => isGoal(spot)).map(([key]) => key);
    const costs = new Map(goals.map((key) => [key, 0]));
    // The list grows while we go through it: a better way to one spot may mean a
    // better way to all spots before it.
    for (const key of goals) {
      const soFar = costs.get(key) ?? 0;
      for (const { from, cost } of comingFrom.get(key) ?? []) {
        if (soFar + cost >= (costs.get(from) ?? Infinity)) continue;
        costs.set(from, soFar + cost);
        goals.push(from);
      }
    }
    return costs;
  }

  /**
   * The best thing to do for someone who stands still at this very spot.
   *
   * @param isBold true takes the shortest way, even if it needs perfect timing, and
   * one small step after the other. That helps somebody who goes around in circles.
   */
  plan(walker: Walker, costs: ReadonlyMap<string, number>, isBold = false): Plan {
    if (costs.get(keyOf(walker)) === 0) return { kind: 'arrived' };
    const wayThroughWater = this.planInWater(walker, costs, isBold);
    if (wayThroughWater) return wayThroughWater;
    const best = this.bestMove(walker, costs, isBold, this.land.movesAt(walker));
    if (!best) throw new Error(`No way on from x ${walker.x}, y ${walker.y}.`);
    const first = best.move;
    if (first.swims) {
      // From a deck into the sky.
      const after = { ...walker };
      this.perform(first, after);
      return { kind: 'swim', toX: after.x, toY: after.y, lands: false };
    }
    if (isBold || !isWalk(first)) return { kind: 'move', move: first };

    // Many small steps in the same direction make one long walk.
    let toX = walker.x + first.direction * 10;
    let spot = this.spots.get(keyOf(walker));
    while (spot) {
      const step = this.bestStep(spot, costs);
      if (!step || !isWalk(step.move) || step.move.direction !== first.direction) break;
      const next = this.spots.get(step.to);
      if (!next || Math.abs(next.y - spot.y) > SMALL_STEP) break;
      toX = next.x;
      if (costs.get(step.to) === 0) break;
      spot = next;
    }
    return { kind: 'walk', toX };
  }

  /**
   * Water has room on all sides, so the robot swims from one spot of the map to the
   * next, in straight lines. Undefined on land, and wherever the map does not help.
   */
  private planInWater(walker: Walker, costs: ReadonlyMap<string, number>, isBold: boolean): Plan | undefined {
    if (!this.land.terrain.carries(walker)) return undefined;
    const key = keyOf(walker);
    const here = this.spots.get(key);
    const from = here ?? this.closestSpot(walker, costs);
    const first = from && this.bestStep(from, costs);
    if (!first) return undefined;
    const toTheMiddle: SwimPlan = { kind: 'swim', toX: from.x, toY: from.y, lands: false };
    const { swims } = first.move;
    if (!swims) {
      // Time to jump out of the water. If that does not work from here, it works from the middle.
      const leap = this.bestMove(walker, costs, isBold, this.land.leapsAt(walker));
      const isGood = leap && leap.cost < (costs.get(key) ?? 0) + SLOPPY_LEAP;
      if (leap && (isGood || isCloseTo(walker, from.x, from.y))) return { kind: 'move', move: leap.move };
      return toTheMiddle;
    }
    if (!here || (isBold && !isCloseTo(walker, from.x, from.y))) return toTheMiddle;
    const straight = !isBold && this.straightWay(walker, here, costs);
    if (straight) return { kind: 'swim', toX: straight.x, toY: straight.y, lands: false };

    // Strokes in the same direction make one long line.
    let { to } = first;
    let end = this.spots.get(to);
    while (end && costs.get(to) !== 0) {
      const step = this.bestStep(end, costs);
      if (step?.move.swims?.across !== swims.across || step.move.swims.down !== swims.down) break;
      ({ to } = step);
      end = this.spots.get(to);
    }
    return end && { kind: 'swim', toX: end.x, toY: end.y, lands: !to.startsWith('water') };
  }

  /** In a sky, nobody flies from square to square: the last spot on the way that can be reached in one line. */
  private straightWay(walker: Walker, here: Spot, costs: ReadonlyMap<string, number>): Spot | undefined {
    if (!this.land.terrain.sky) return undefined;
    let found: Spot | undefined;
    let spot: Spot | undefined = here;
    for (let i = 0; i < FLYER_LOOKS && spot; i++) {
      const step: Step | undefined = this.bestStep(spot, costs);
      if (!step?.to.startsWith('water')) break;
      spot = this.spots.get(step.to);
      if (!spot || !this.isOpenWay(walker, spot)) break;
      found = spot;
      if (costs.get(step.to) === 0) break;
    }
    return found;
  }

  /** Is nothing in the way of somebody who presses the keys for this direction until they are there? */
  private isOpenWay({ x, y }: Walker, to: Spot): boolean {
    const { blocks, walls } = this.land.terrain;
    const things = [...blocks.map((it) => ({ ...it, bottom: it.y + it.height })), ...walls.map((it) => ({ ...it, y: it.top }))];
    const [across, down] = [Math.sign(to.x - x) * FLY.across, Math.sign(to.y - y) * FLY.up];
    const seconds = Math.max(Math.abs(to.x - x) / FLY.across, Math.abs(to.y - y) / FLY.up);
    for (let t = 0; t <= seconds; t += 0.04) {
      const atX = Math.abs(across * t) < Math.abs(to.x - x) ? x + across * t : to.x;
      const atY = Math.abs(down * t) < Math.abs(to.y - y) ? y + down * t : to.y;
      const room = BODY.halfWidth + FLYER_ROOM;
      const isBlocked = things.some(
        (it) => atX + room > it.x && atX - room < it.x + it.width && atY > it.y - FLYER_ROOM && atY - BODY.height < it.bottom + FLYER_ROOM,
      );
      if (isBlocked) return false;
    }
    return true;
  }

  /** How long the way still is for somebody in the air or in the water, wherever they are. */
  costFrom(walker: Walker, costs: ReadonlyMap<string, number>): number {
    return this.closest(walker, costs).cost;
  }

  /** Somewhere between the spots of the map: which one of them is the best to start from? */
  private closestSpot(walker: Walker, costs: ReadonlyMap<string, number>): Spot | undefined {
    return this.closest(walker, costs).spot;
  }

  private closest({ x, y }: Walker, costs: ReadonlyMap<string, number>): { spot: Spot | undefined; cost: number } {
    let [closest, fewest]: [Spot | undefined, number] = [undefined, Infinity];
    for (const [key, spot] of this.spots) {
      const way = Math.hypot(spot.x - x, spot.y - y);
      const cost = way / SWIM.across + (costs.get(key) ?? Infinity);
      if (key.startsWith('water') && way < SWIMMER_LOOKS && cost < fewest) [closest, fewest] = [spot, cost];
    }
    return { spot: closest, cost: fewest };
  }

  /** Tries these moves from exactly here and picks the one that ends best. */
  private bestMove(
    walker: Walker,
    costs: ReadonlyMap<string, number>,
    isBold: boolean,
    moves: readonly Move[],
  ): { move: Move; cost: number } | undefined {
    let best: { move: Move; cost: number } | undefined;
    for (const move of moves) {
      const after = { ...walker };
      const exposure = this.perform(move, after);
      const rest = costs.get(keyOf(after));
      if (!exposure || rest === undefined) continue;
      const isFragile = !isBold && needsPerfectTiming(this.perform, move, walker, after);
      const cost = rest + this.costOf({ move, exposure, isFragile });
      if (!best || cost < best.cost) best = { move, cost };
    }
    return best;
  }

  private bestStep(spot: Spot, costs: ReadonlyMap<string, number>): Step | undefined {
    const total = (step: Step): number => this.costOf(step) + (costs.get(step.to) ?? Infinity);
    return spot.steps.reduce<Step | undefined>(
      (best, step) => (total(step) < (best ? total(best) : Infinity) ? step : best),
      undefined,
    );
  }

  private costOf({ move, exposure, isFragile }: Omit<Step, 'to'>): number {
    const costIn = ({ place }: Pick<Step['exposure'][number], 'place'>): number => (place === 'pool' ? COLD_COST : 1);
    const seconds = exposure.reduce((sum, part) => sum + part.seconds * costIn(part), 0);
    // Some short walks end with a fall into the water.
    if (isWalk(move)) return exposure.some(({ place }) => place === 'pool') ? seconds : 0.05;
    if (move.swims) return seconds * (this.land.terrain.sky ? FLYER_SHARE : STROKE_SHARE);
    if (move.rides) return seconds;
    // Nobody wants to wait for a floe while they swim next to it.
    const patience = move.tide === undefined ? 0 : TIDE_COST * costIn(exposure[0] ?? { place: 'safe' });
    return seconds + this.effortOf(move) + patience + (isFragile ? FRAGILE_COST : 0);
  }

  private effortOf({ isStormy, isHot, thrown, falls }: Move): number {
    if (isStormy) return STORM_COST;
    if (isHot) return this.heatCost;
    return thrown !== undefined || falls ? WAIT_COST : JUMP_COST;
  }
}

const routers = new Map<string, Router>();

/**
 * Exploring a planet takes a while, so all robots share the same map of it. A gale
 * carries jumps so far that it needs a map of its own.
 */
export function routerFor(planet: Planet, adventure?: Adventure, gale?: Gale): Router {
  const key = `${planet.id} ${adventure?.mission.title} ${gale?.push}`;
  const router = routers.get(key) ?? new Router(new Land(planet, adventure, gale));
  routers.set(key, router);
  return router;
}

const isWalk = ({ runUp, falls, swims, rides, glides }: Move): boolean =>
  runUp === undefined && !falls && !swims && !rides && !glides;
