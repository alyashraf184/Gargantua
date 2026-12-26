import { describe, expect, it } from 'vitest';
import { BODY, CHASE, EEL, LANTERN, PULSE } from '../src/config/adventureTuning';
import { SWIM } from '../src/config/tuning';
import { planetById } from '../src/data/planets';
import { gearOf } from '../src/logic/adventure/gear';
import { placeAt } from '../src/logic/comfort';
import { openWater, waterFrom } from '../src/logic/openWater';
import { TICK } from './helpers';
import { startAdventure } from './playground';

const PLANET = 'trappist-1f';
const { layout } = planetById(PLANET);
const sea = layout.sea!;
/** Nothing but water and ice. */
const EMPTY = { creatures: [], phantoms: [], phantomWalls: [], brittle: [] };
const start = (changes = {}, stepsDone = 0) => startAdventure(PLANET, { changes: { ...EMPTY, ...changes }, stepsDone });

/** The first hole in the ice, and the open water of the deep. */
const HOLE = 1600;
const DEEP = { x: 3420, y: 1500 };
/** Under the big ice. */
const LID = layout.blocks!.find(({ x, width }) => x < DEEP.x && x + width > DEEP.x)!;

describe('water', () => {
  it('is found below the ice, and its holes are open to the sky', () => {
    const { terrain } = start();
    expect(waterFrom(terrain)).toEqual({ from: 1400, to: 5300 });
    expect(openWater(terrain)).toEqual([
      { from: 1400, to: 1760 },
      { from: 2420, to: 2700 },
      { from: 3960, to: 4200 },
      { from: 5020, to: 5300 },
    ]);
  });

  it('is not there on a dry planet', () => {
    const { terrain } = startAdventure('trappist-1e');
    expect(waterFrom(terrain)).toBeUndefined();
    expect(openWater(terrain)).toEqual([]);
    expect(terrain.isDeep(10_000)).toBe(false);
  });
});

describe('swimming', () => {
  it('starts softly: whoever falls in sinks a bit, comes back up, and floats', () => {
    const { walker, terrain, put, play } = start();
    // As high as a jump from the ice.
    put(HOLE, 665);
    let deepest = 0;
    play(4, {}, () => (deepest = Math.max(deepest, walker.y)));
    expect(deepest).toBeGreaterThan(terrain.floatLine + 15);
    expect(deepest).toBeLessThan(terrain.floatLine + 80);
    expect(walker.y).toBeCloseTo(terrain.floatLine, 0);
    expect(walker.vy).toBe(0);
    // The head is in the air, so nobody runs out of it here.
    expect(placeAt(layout, walker.x, walker.y)).toBe('safe');
  });

  it('goes up, down and to the sides with the promised speed', () => {
    const { walker, put, play } = start();
    const speedWith = (keys: object): { vx: number; vy: number } => {
      put(DEEP.x, DEEP.y);
      play(0.6, keys);
      return { vx: walker.vx, vy: walker.vy };
    };
    expect(speedWith({ dives: true }).vy).toBeCloseTo(SWIM.down);
    expect(speedWith({ holdsJump: true }).vy).toBeCloseTo(-SWIM.up);
    expect(speedWith({ direction: -1 }).vx).toBeCloseTo(-SWIM.across);
    // Without a key, the water carries you.
    expect(speedWith({})).toEqual({ vx: 0, vy: 0 });
    expect(walker.y).toBe(DEEP.y);
  });

  it('ends at the bottom, where you can walk', () => {
    const { walker, terrain, put, play } = start();
    put(DEEP.x, DEEP.y);
    play(4, { dives: true });
    expect(walker.y).toBe(terrain.groundY(DEEP.x));
    play(0.5, { direction: 1 });
    expect(walker.standingOn).toBe('ground');
    expect(walker.x).toBeGreaterThan(DEEP.x + 50);
  });

  it('stops at the ice above, and at the rocks beside', () => {
    const { walker, put, play } = start();
    put(DEEP.x, LID.y + LID.height + 200);
    play(3, { holdsJump: true });
    expect(walker.y).toBe(LID.y + LID.height + BODY.height);
    const rock = layout.blocks!.find(({ x }) => x === 3560)!;
    put(rock.x - 100, rock.y + rock.height / 2 + BODY.height / 2);
    play(3, { direction: 1 });
    expect(walker.x).toBeLessThan(rock.x);
    expect(walker.x).toBeGreaterThan(rock.x - 30);
  });

  it('never carries anybody above the surface, but a jump does', () => {
    const { walker, terrain, put, play } = start();
    put(HOLE, terrain.floatLine + 60);
    let highest = Infinity;
    const watch = (): void => void (highest = Math.min(highest, walker.y));
    // Holding the key for long enough jumps, too. So this one lets go at the top.
    while (walker.y > terrain.floatLine + 6) play(TICK, { holdsJump: true }, watch);
    play(1, {}, watch);
    expect(highest).toBeCloseTo(terrain.floatLine, 0);
    play(TICK, { jump: true, holdsJump: true });
    play(0.5, { holdsJump: true }, watch);
    expect(highest).toBeLessThan(sea.y - 90);
  });

  it('jumps by itself for somebody who keeps holding the key at the top', () => {
    const { walker, terrain, put, play } = start();
    put(HOLE, terrain.floatLine);
    let highest = Infinity;
    play(SWIM.leapsAfterSeconds + 0.6, { holdsJump: true }, () => void (highest = Math.min(highest, walker.y)));
    expect(highest).toBeLessThan(sea.y - 90);
  });

  it('is never disturbed by the jetpack, which uses the same key', () => {
    const { run, put, play } = startAdventure(PLANET, { changes: EMPTY, gear: gearOf(new Set(['jetpack'])) });
    put(DEEP.x, DEEP.y);
    for (let i = 0; i < 4; i++) {
      play(TICK, { jump: true, holdsJump: true });
      play(0.3, { holdsJump: true });
      play(0.1);
      expect(run.isJetting).toBe(false);
    }
  });

  it('lets you jump back onto the ice at every hole', () => {
    const { walker, terrain, put, play } = start();
    for (const { from, to } of openWater(terrain)) {
      for (const direction of [-1, 1] as const) {
        put(direction < 0 ? from + 24 : to - 24, terrain.floatLine);
        play(TICK, { jump: true, holdsJump: true, direction });
        play(1.2, { holdsJump: true, direction });
        expect(walker.y, `${from} to ${to}, ${direction}`).toBeLessThanOrEqual(800);
        expect(walker.standingOn).not.toBeNull();
      }
    }
  });
});

describe('the air in the suit', () => {
  const airAt = (x: number, y: number, isHonest = false) => placeAt(layout, x, y, isHonest);

  it('is only used while the helmet is under water', () => {
    expect(airAt(HOLE, sea.y + SWIM.floatDepth)).toBe('safe');
    expect(airAt(HOLE, sea.y + SWIM.helmet + 5)).toBe('harsh');
    expect(airAt(DEEP.x, DEEP.y)).toBe('harsh');
  });

  it('comes back in the bubbles, but not in Reality View, because we made them up', () => {
    for (const { x, top } of sea.bubbles) {
      expect(airAt(x, top + 100)).toBe('safe');
      expect(airAt(x, top + 100, true)).toBe('harsh');
      expect(airAt(x + 80, top + 100)).toBe('harsh');
    }
  });

  it('is enough to swim from any bubbles or hole to the next ones, twice as far as needed', () => {
    const { terrain } = start();
    const places = [
      ...openWater(terrain).map(({ from, to }) => ({ from, to, y: sea.y })),
      ...sea.bubbles.map(({ x, top }) => ({ from: x, to: x, y: top })),
    ].sort((a, b) => a.from - b.from);
    const { drainSeconds } = planetById(PLANET).hazard;
    places.slice(1).forEach((place, i) => {
      const before = places[i];
      const far = Math.max(0, place.from - before.to) + Math.abs(place.y - before.y);
      expect(far / SWIM.across, `${before.to} to ${place.from}`).toBeLessThan(drainSeconds / 2);
    });
  });
});

describe('a lantern jelly', () => {
  const HOME = { x: DEEP.x, y: 1450, range: 100 };
  const only = () => start({ creatures: [{ kind: 'lantern', ...HOME }] });

  it('floats up and down forever, and never leaves its place', () => {
    const { run, put, play } = only();
    put(400);
    const heights: number[] = [];
    play(20, {}, () => {
      const [{ x, y }] = run.creatures;
      heights.push(y);
      expect(Math.abs(x - HOME.x)).toBeLessThanOrEqual(LANTERN.sway);
    });
    expect(Math.min(...heights)).toBeCloseTo(HOME.y - HOME.range, -1);
    expect(Math.max(...heights)).toBeCloseTo(HOME.y + HOME.range, -1);
  });

  it('stings whoever touches it, but not in Reality View and not while it is stunned', () => {
    const touch = (keys: object, before?: (it: ReturnType<typeof only>) => void): string[] => {
      const it = only();
      it.put(HOME.x, HOME.y + BODY.height / 2);
      before?.(it);
      it.play(0.3, keys);
      return it.kinds().filter((kind) => kind.startsWith('hurt'));
    };
    expect(touch({})).toEqual(['hurt lantern']);
    expect(touch({ isHonest: true })).toEqual([]);
    expect(touch({}, ({ run, terrain }) => run.creatures[0].stun(terrain, 3))).toEqual([]);
  });
});

describe('a keyhole eel', () => {
  const HOLE_AT = { x: 3000, y: 1500, facing: 1 } as const;
  const only = () => start({ creatures: [{ kind: 'eel', ...HOLE_AT }] });
  const near = HOLE_AT.x + 140;

  it('warns first, and then shoots out exactly as far as it is long', () => {
    const { run, put, play, kinds } = only();
    const [eel] = run.creatures;
    put(near, HOLE_AT.y + 20);
    play(EEL.warningSeconds - 0.05);
    expect(eel.mood).toBe('warning');
    expect(eel.isDangerous).toBe(false);
    put(400);
    let farthest = 0;
    play(3, {}, () => (farthest = Math.max(farthest, eel.x - HOLE_AT.x)));
    expect(farthest).toBeLessThan(EEL.reach + 10);
    expect(kinds().some((kind) => kind.startsWith('hurt'))).toBe(false);
  });

  it('gives enough time to swim away', () => {
    const { put, play, kinds } = only();
    put(near, HOLE_AT.y + 20);
    play(0.25);
    play(2, { direction: 1 });
    expect(kinds().some((kind) => kind.startsWith('hurt'))).toBe(false);
  });

  it('bites whoever stays, and calms down in Reality View', () => {
    const lazy = only();
    lazy.put(near, HOLE_AT.y + 20);
    lazy.play(2);
    expect(lazy.kinds()).toContain('hurt eel');
    const honest = only();
    honest.put(near, HOLE_AT.y + 20);
    honest.play(2, { isHonest: true });
    expect(honest.run.creatures[0].mood).toBe('hidden');
  });

  it('never sees anybody behind its rock', () => {
    const { run, put, play } = only();
    put(HOLE_AT.x - 60, HOLE_AT.y + 20);
    play(1);
    expect(run.creatures[0].mood).toBe('hidden');
  });

  it('can be stunned on its way out, but not in its hole', () => {
    const { run, put, play } = only();
    const [eel] = run.creatures;
    put(near, HOLE_AT.y + 20);
    play(TICK, { pulse: true });
    expect(eel.stunnedFor).toBe(0);
    play(Math.max(PULSE.pauseSeconds, 0.4) + TICK);
    play(TICK, { pulse: true });
    expect(eel.stunnedFor).toBeGreaterThan(0);
  });
});

describe('the quick frost', () => {
  /** Right after the lighthouse has started. */
  const escape = () => {
    const it = start({}, 1);
    it.put(DEEP.x);
    it.run.useMachine();
    it.play(TICK);
    return it;
  };

  it('starts behind you, and comes closer until you move', () => {
    const { run, walker, play } = escape();
    const { head } = run.mission.chase!;
    expect(walker.x - run.chase.front!).toBeCloseTo(head, -1);
    const before = run.chase.front!;
    play(1);
    expect(run.chase.front!).toBeGreaterThan(before);
  });

  it('is a fair hunter: slower when it is close, faster when it is far away', () => {
    const { run, walker, play } = escape();
    const { speed } = run.mission.chase!;
    const paceAt = (distance: number): number => {
      walker.x = 4000;
      run.chase.front = walker.x - distance;
      const before = run.chase.front;
      play(TICK);
      return (run.chase.front - before) / TICK / speed;
    };
    expect(paceAt(60)).toBeCloseTo(CHASE.slowest, 1);
    expect(paceAt(CHASE.distance)).toBeCloseTo(1, 1);
    expect(paceAt(2000)).toBeCloseTo(CHASE.fastest, 1);
    // Nobody who keeps swimming can lose.
    expect(speed).toBeLessThan(SWIM.across);
  });

  it('hurts, throws forward, and starts again after waking up', () => {
    const { run, walker, play, kinds } = escape();
    run.chase.front = walker.x + 5;
    play(TICK);
    expect(kinds()).toContain('hurt frost');
    expect(walker.vx).toBeGreaterThan(0);
    run.chase.reset();
    expect(run.chase.front).toBeUndefined();
  });

  it('is not there before the escape', () => {
    const { run, play } = start();
    play(1);
    expect(run.chase.front).toBeUndefined();
  });
});
