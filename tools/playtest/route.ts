import type { Planet } from '../../src/data/types';
import type { Walker } from '../../src/logic/walker';
import { explore, keyOf, moverOn, MOVES, type Move, type Spot, type Step } from '../../tests/explorer';

/**
 * Plans how to get from one spot on a planet to another. It uses the robot from
 * the unit tests, which has tried every walk and jump on the whole planet.
 */

/** What to do next: walk to a place, or do one jump. */
export type Plan = { kind: 'arrived' } | { kind: 'walk'; toX: number } | { kind: 'jump'; move: Move };

/** Jumping costs extra, so the robot only jumps where a person would. */
const JUMP_COST = 1.2;
/** Walking over an edge higher than this is a fall. Do that slowly. */
const SMALL_STEP = 14;

export class Router {
  private readonly spots: Map<string, Spot>;
  private readonly perform;

  constructor(planet: Planet) {
    this.spots = explore(planet).spots;
    this.perform = moverOn(planet);
  }

  /** For every spot: how long it takes to get from there to a goal. */
  costsTo(isGoal: (spot: Spot) => boolean): Map<string, number> {
    const comingFrom = new Map<string, { from: string; cost: number }[]>();
    for (const [from, spot] of this.spots) {
      for (const step of spot.steps) {
        const list = comingFrom.get(step.to) ?? [];
        list.push({ from, cost: costOf(step) });
        comingFrom.set(step.to, list);
      }
    }
    const costs = new Map<string, number>();
    const queue: { key: string; cost: number }[] = [];
    for (const [key, spot] of this.spots) if (isGoal(spot)) queue.push({ key, cost: 0 });
    while (queue.length > 0) {
      queue.sort((a, b) => b.cost - a.cost);
      const next = queue.pop();
      if (!next || costs.has(next.key)) continue;
      costs.set(next.key, next.cost);
      for (const { from, cost } of comingFrom.get(next.key) ?? []) {
        if (!costs.has(from)) queue.push({ key: from, cost: next.cost + cost });
      }
    }
    return costs;
  }

  /** The best thing to do for someone who stands still at this very spot. */
  plan(walker: Walker, costs: ReadonlyMap<string, number>): Plan {
    if (costs.get(keyOf(walker)) === 0) return { kind: 'arrived' };
    const first = this.bestMove(walker, costs);
    if (first.runUp !== undefined) return { kind: 'jump', move: first };

    // Many small steps in the same direction make one long walk.
    let toX = walker.x + first.direction * 10;
    let spot = this.spots.get(keyOf(walker));
    while (spot) {
      const step = bestStep(spot, costs);
      if (!step || step.move.runUp !== undefined || step.move.direction !== first.direction) break;
      const next = this.spots.get(step.to);
      if (!next || Math.abs(next.y - spot.y) > SMALL_STEP) break;
      toX = next.x;
      if (costs.get(step.to) === 0) break;
      spot = next;
    }
    return { kind: 'walk', toX };
  }

  /** Tries every move from exactly here and picks the one that ends best. */
  private bestMove(walker: Walker, costs: ReadonlyMap<string, number>): Move {
    let best: { move: Move; cost: number } | undefined;
    for (const move of MOVES) {
      const after = { ...walker };
      const exposure = this.perform(move, after);
      const rest = costs.get(keyOf(after));
      if (!exposure || rest === undefined) continue;
      const cost = rest + costOf({ move, exposure });
      if (!best || cost < best.cost) best = { move, cost };
    }
    if (!best) throw new Error(`No way on from x ${walker.x}, y ${walker.y}.`);
    return best.move;
  }
}

function costOf({ move, exposure }: Pick<Step, 'move' | 'exposure'>): number {
  if (move.runUp === undefined) return 0.05;
  return exposure.reduce((sum, { seconds }) => sum + seconds, JUMP_COST);
}

function bestStep(spot: Spot, costs: ReadonlyMap<string, number>): Step | undefined {
  const total = (step: Step): number => costOf(step) + (costs.get(step.to) ?? Infinity);
  return spot.steps.reduce<Step | undefined>(
    (best, step) => (total(step) < (best ? total(best) : Infinity) ? step : best),
    undefined,
  );
}
