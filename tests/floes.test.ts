import { describe, expect, it } from 'vitest';
import { BODY, FLOES, GUARDIAN } from '../src/config/adventureTuning';
import { SWIM } from '../src/config/tuning';
import type { FloePlan, GuardianMove } from '../src/data/adventure';
import { adventureOf } from '../src/data/adventures';
import { planetById, SOURCES } from '../src/data/planets';
import { findAdventureProblems } from '../src/logic/adventure/check';
import { floeOf, ledgesOf, restingLedge } from '../src/logic/adventure/floes';
import type { GuardianMood } from '../src/logic/adventure/guardian';
import { placeAt, stepComfort } from '../src/logic/comfort';
import { ledgeY, Terrain } from '../src/logic/terrain';
import { TICK } from './helpers';
import { startAdventure } from './playground';

/** LHS 1140 b, where the ground itself goes for a swim. */
const PLANET = 'lhs-1140-b';
const { layout } = planetById(PLANET);
const plans = adventureOf(PLANET)?.floes ?? [];
const EMPTY = { creatures: [], shards: [] };
const start = (changes = {}, stepsDone = 0) => startAdventure(PLANET, { changes: { ...EMPTY, ...changes }, stepsDone });
/** One round: a rest, a trip, another rest, and the trip back. */
const ROUND = (FLOES.restSeconds + FLOES.driftSeconds) * 2;

describe('the floes', () => {
  const onFirst = () => {
    const it = start();
    const { y, width, stops } = plans[0];
    it.put(stops[0] + width / 2, y);
    it.play(TICK);
    return it;
  };

  it('rest and drift, all at the same time', () => {
    const { run, play } = start();
    const { floes } = run;
    const first = plans.map(({ stops }) => stops[0]);
    const second = plans.map(({ stops }) => stops[1]);
    const places = (): number[] => floes.floes.map(({ x }) => Math.round(x));
    play(FLOES.restSeconds - 0.1);
    expect(floes.isResting).toBe(true);
    expect(places()).toEqual(first);
    play(FLOES.driftSeconds / 2);
    expect(floes.isResting).toBe(false);
    play(FLOES.driftSeconds / 2 + 0.3);
    expect(floes.isResting).toBe(true);
    expect(places()).toEqual(second);
    play(FLOES.restSeconds + FLOES.driftSeconds);
    expect(places()).toEqual(first);
  });

  it('start slowly and stop slowly', () => {
    const { run, play } = start();
    const speeds: number[] = [];
    play(ROUND, {}, () => speeds.push(Math.abs(run.floes.floes[0].speed)));
    const way = Math.abs(plans[0].stops[1] - plans[0].stops[0]);
    expect(Math.max(...speeds)).toBeCloseTo((way / FLOES.driftSeconds) * 1.5, -1);
    speeds.forEach((speed, i) => i > 0 && expect(Math.abs(speed - speeds[i - 1])).toBeLessThan(6));
  });

  it('carry whoever stands on them', () => {
    const { run, walker, play } = onFirst();
    const place = walker.x - run.floes.floes[0].x;
    play(ROUND * 2, {}, () => {
      expect(walker.standingOn).not.toBeNull();
      expect(walker.x - run.floes.floes[0].x).toBeCloseTo(place, 5);
      expect(walker.y).toBe(plans[0].y);
    });
  });

  it('are as easy to walk on as the ground', () => {
    const { run, walker, body, play } = onFirst();
    play(FLOES.restSeconds + 0.6);
    const from = walker.x - run.floes.floes[0].x;
    play(0.3, { direction: 1 });
    const walked = walker.x - run.floes.floes[0].x - from;
    expect(walked).toBeGreaterThan(5);
    expect(walked).toBeLessThan(body.walkSpeed * 0.3);
  });

  it('give their speed to whoever jumps off', () => {
    const { run, walker, play } = onFirst();
    play(FLOES.restSeconds + FLOES.driftSeconds / 2);
    const { speed } = run.floes.floes[0];
    expect(speed).toBeGreaterThan(80);
    play(TICK, { jump: true, holdsJump: true });
    expect(walker.standingOn).toBeNull();
    expect(Math.abs(walker.vx - speed)).toBeLessThan(10);
  });

  it('start again from the beginning when somebody wakes up', () => {
    const { run, play } = start();
    play(FLOES.restSeconds + 1);
    run.floes.reset();
    expect(run.floes.isResting).toBe(true);
    expect(run.floes.floes.map(({ x }) => x)).toEqual(plans.map(({ stops }) => stops[0]));
  });

  it('are always one single ledge each', () => {
    const { run, terrain, play } = start();
    const first = terrain.ledges.length - plans.length * 3 - terrain.blocks.length;
    play(ROUND, {}, () => {
      run.floes.floes.forEach(({ x }, index) => {
        const there = [0, 1, 2].map((part) => first + index * 3 + part).filter((it) => !terrain.goneLedges.has(it));
        expect(there).toHaveLength(1);
        expect(terrain.ledges[there[0]].x).toBeCloseTo(x, 6);
      });
    });
  });

  it('know which ledge belongs to which floe', () => {
    const [plan] = plans;
    expect(ledgesOf(plan).map(({ x }) => x)).toEqual([plan.stops[0], ...plan.stops]);
    expect(floeOf(restingLedge(2, 1), plans.length)).toEqual({ index: 2, tide: 1 });
    expect(floeOf(3, plans.length)).toEqual({ index: 1, tide: undefined });
    expect(floeOf(-1, plans.length)).toBeUndefined();
    expect(floeOf(plans.length * 3, plans.length)).toBeUndefined();
  });

  it('drift only in the adventure. In calm mode, there is one for every step', () => {
    const calm = new Terrain(layout);
    const { terrain } = start();
    const isThere = (it: Terrain, index: number): boolean => !it.goneLedges.has(index);
    layout.ledges.forEach(({ floe }, index) => {
      expect(isThere(calm, index)).toBe(true);
      expect(isThere(terrain, index)).toBe(floe !== 'calm');
    });
    expect(layout.ledges.filter(({ floe }) => floe === 'calm').length).toBeGreaterThan(plans.length);
  });
});

describe('icy water', () => {
  const { sea } = layout;
  const X = 2000;

  it('is bad from the boots on, everywhere, and in Reality View as well', () => {
    const surface = sea?.y ?? 0;
    for (const isHonest of [false, true]) {
      expect(placeAt(layout, X, surface + SWIM.depth + 1, isHonest)).toBe('pool');
      expect(placeAt(layout, 4100, 900, isHonest)).toBe('pool');
    }
    expect(placeAt(layout, X, surface - 12)).toBe('safe');
  });

  it('empties the suit in a few seconds, and only then costs a heart', () => {
    const { run, walker, play, put } = start();
    const { hazard } = planetById(PLANET);
    // In the real game, the scene looks after the suit in the same way.
    const swim = (seconds: number): void =>
      play(seconds, {}, () => {
        run.comfort = stepComfort(run.comfort, run.placeAt(walker.x, walker.y), hazard, TICK);
      });
    put(X, 900);
    swim(1.5);
    expect(walker.y).toBeGreaterThan(800);
    expect(run.comfort).toBeGreaterThan(0);
    expect(run.vitals.hearts).toBe(5);
    swim(4);
    expect(run.comfort).toBe(0);
    expect(run.vitals.hearts).toBeLessThan(5);
  });

  it('is said to be cold for a good reason', () => {
    const [danger] = adventureOf(PLANET)?.dangers ?? [];
    expect(danger.name).toBe('Icy water');
    expect(danger.tag).not.toBe('imagined');
    for (const source of danger.sources) expect(SOURCES).toHaveProperty(source);
  });
});

describe('the great ray', () => {
  const meet = (rounds: GuardianMove[][]) => {
    const plan = adventureOf(PLANET)?.guardian;
    if (!plan) throw new Error('Nobody is at home.');
    const it = start({ guardian: { ...plan, rounds } }, 2);
    const guardian = it.run.guardian!;
    const until = (mood: GuardianMood, keys = {}): void => {
      for (let t = 0; t < 30 && guardian.mood !== mood; t += TICK) it.play(TICK, keys);
      expect(guardian.mood).toBe(mood);
    };
    return { ...it, guardian, until };
  };
  const { arena } = adventureOf(PLANET)!.guardian!;
  const middle = (arena.from + arena.to) / 2;
  /** Swoops once, while somebody stands here. */
  const swoopAt = (x: number, moveTo = x) => {
    const it = meet([['swoop']]);
    it.put(x);
    it.until('gathering');
    it.play(0.3);
    it.put(moveTo);
    it.until('swooping');
    it.until('waiting');
    return it;
  };

  it('shows its way long before it flies', () => {
    const { guardian, put, until, play } = meet([['swoop']]);
    put(middle);
    until('gathering');
    play(TICK);
    expect(guardian.swoop).toBeDefined();
    expect(GUARDIAN.gatherSeconds).toBeGreaterThanOrEqual(1.5);
  });

  it('aims at the part where you are, and leaves the rest alone', () => {
    const right = arena.to - GUARDIAN.halfWidth;
    expect(swoopAt(middle).kinds()).toContain('hurt guardian');
    expect(swoopAt(middle, right).kinds()).not.toContain('hurt guardian');
    expect(swoopAt(right).kinds()).toContain('hurt guardian');
    expect(swoopAt(right, middle).kinds()).not.toContain('hurt guardian');
  });

  it('flies high enough to walk below, and low enough to hit', () => {
    const { guardian } = meet([['swoop']]);
    for (const isLowInMiddle of [true, false]) {
      const swoop = { from: arena.from + GUARDIAN.halfWidth, to: arena.to - GUARDIAN.halfWidth, isLowInMiddle };
      const heights = Array.from({ length: 41 }, (_, i) => guardian.heightAt(swoop, swoop.from + ((swoop.to - swoop.from) * i) / 40));
      expect(Math.min(...heights)).toBe(GUARDIAN.swoopLow);
      expect(Math.max(...heights)).toBe(GUARDIAN.swoopHigh);
      expect(guardian.isLowOver(swoop, middle)).toBe(isLowInMiddle);
      expect(guardian.isLowOver(swoop, swoop.from)).toBe(!isLowInMiddle);
    }
    expect(GUARDIAN.swoopHigh).toBeGreaterThan(BODY.height * 2);
  });

  it('gives you time to run to a safe place', () => {
    const { guardian, body } = meet([['swoop']]);
    const swoop = { from: arena.from + GUARDIAN.halfWidth, to: arena.to - GUARDIAN.halfWidth, isLowInMiddle: true };
    let x = middle;
    while (guardian.isLowOver(swoop, x)) x++;
    expect((x - middle) / body.walkSpeed).toBeLessThan(GUARDIAN.gatherSeconds);
  });

  it('comes down to the ground again, and is dizzy after its last glide', () => {
    const { guardian, terrain, until, put, play, run } = meet([['swoop']]);
    put(middle);
    until('gathering');
    // She aims at the middle, so this end is safe.
    play(TICK);
    put(arena.to - GUARDIAN.halfWidth);
    until('dizzy');
    play(1);
    expect(guardian.y).toBe(terrain.groundY(guardian.x));
    expect(guardian.swoop).toBeUndefined();
    expect(run.vitals.hearts).toBe(5);
  });

  it('forgets its way when it falls asleep', () => {
    const { guardian, put, until, play } = meet([['swoop']]);
    put(middle);
    until('gathering');
    play(0.2);
    guardian.reset();
    expect(guardian.mood).toBe('asleep');
    expect(guardian.swoop).toBeUndefined();
    expect(guardian.x).toBe(guardian.plan.home);
  });
});

describe('the checks for floes', () => {
  const planet = planetById(PLANET);
  const adventure = adventureOf(PLANET)!;
  const problemsWith = (changed: Partial<FloePlan>): string[] =>
    findAdventureProblems(planet, { ...adventure, floes: [{ ...plans[0], ...changed }, ...plans.slice(1)] }, SOURCES);

  it('are happy with the real ones', () => {
    expect(findAdventureProblems(planet, adventure, SOURCES)).toEqual([]);
  });

  it('notice floes on land, on the ground, or on top of each other', () => {
    expect(problemsWith({ stops: [1100, 1653] })).not.toEqual([]);
    expect(problemsWith({ y: 640 })).not.toEqual([]);
    expect(problemsWith({ stops: [1450, 1830] })).not.toEqual([]);
  });

  it('put every ledge of a floe right above the water', () => {
    for (const plan of plans) {
      for (const ledge of ledgesOf(plan)) expect(ledgeY(ledge, ledge.x)).toBeLessThan(layout.sea?.y ?? 0);
    }
  });
});
