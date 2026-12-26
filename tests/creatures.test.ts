import { describe, expect, it } from 'vitest';
import { LEAPER, PULSE, SKATER } from '../src/config/adventureTuning';
import { planetById } from '../src/data/planets';
import type { Creature, CreatureNews } from '../src/logic/adventure/creature';
import { Leaper } from '../src/logic/adventure/leaper';
import { Skater } from '../src/logic/adventure/skater';
import { terrainFor, TICK } from './helpers';
import { startAdventure } from './playground';

const ICE = terrainFor(planetById('trappist-1h'));
const FIRE = planetById('55-cancri-e');
const ROAMS = { from: 3850, to: 4260 };
const POOL = FIRE.layout.pools[1]!;

interface Watched {
  what: CreatureNews;
  at: number;
}

/** Steps a creature near somebody, and writes down what it does. */
function watch(creature: Creature, x: number, seconds: number, isFair = true): Watched[] {
  const terrain = creature.kind === 'skater' ? ICE : terrainFor(FIRE);
  const prey = { x, y: terrain.groundY(x), isOnGround: true, isFair };
  const log: Watched[] = [];
  for (let t = 0; t < seconds; t += TICK) {
    const what = creature.step(TICK, prey, terrain);
    if (what) log.push({ what, at: t });
  }
  return log;
}

const ALL = [
  { name: 'skater', make: () => new Skater(ROAMS), near: 4000, warning: SKATER.aimSeconds },
  { name: 'leaper', make: () => new Leaper(POOL), near: POOL.from - 40, warning: LEAPER.warningSeconds },
];

describe.each(ALL)('a $name', ({ make, near, warning }) => {
  it('always warns before it strikes', () => {
    const log = watch(make(), near, 60);
    const strikes = log.filter(({ what }) => what === 'strikes');
    expect(strikes.length).toBeGreaterThan(5);
    for (const { at } of strikes) {
      const warned = log.filter((it) => it.what === 'warns' && it.at < at).at(-1)!;
      expect(at - warned.at).toBeGreaterThan(warning - 0.05);
    }
  });

  it('leaves somebody alone who cannot be found, or who is far away', () => {
    expect(watch(make(), near, 20, false)).toEqual([]);
    expect(watch(make(), near + 1200, 20)).toEqual([]);
  });

  it('is harmless for the promised time after a pulse', () => {
    const creature = make();
    watch(creature, near, 1.9);
    expect(creature.stun(ICE, PULSE.stunSeconds)).toBe(true);
    expect(creature.stun(ICE, PULSE.stunSeconds)).toBe(false);
    watch(creature, near, PULSE.stunSeconds - 0.1);
    expect(creature.isDangerous).toBe(false);
    expect(creature.mood).toBe('stunned');
    watch(creature, near, 0.2);
    expect(creature.mood).not.toBe('stunned');
  });

  it('goes home after a reset, and needs a moment before it hunts again', () => {
    const creature = make();
    watch(creature, near, 2);
    creature.reset();
    expect(creature.isDangerous).toBe(false);
    expect(watch(creature, near, 1.2)).toEqual([]);
  });
});

describe('a skater', () => {
  it('never leaves its stretch, and lies on the ground', () => {
    const skater = new Skater(ROAMS);
    for (let t = 0; t < 40; t += TICK) {
      const x = 4050 + Math.sin(t) * 400;
      skater.step(TICK, { x, y: ICE.groundY(x), isOnGround: true, isFair: true }, ICE);
      expect(skater.x).toBeGreaterThanOrEqual(ROAMS.from);
      expect(skater.x).toBeLessThanOrEqual(ROAMS.to);
      expect(skater.y).toBeCloseTo(ICE.groundY(skater.x) - skater.size);
    }
  });

  it('can be jumped over', () => {
    const { run, walker, put, play, kinds } = startAdventure('trappist-1h');
    const skater = run.creatures.find((it) => it instanceof Skater)!;
    put(skater.x - 200);
    // Wait until it comes, and jump.
    let hasJumped = false;
    play(6, {}, () => {
      const isClose = skater.mood === 'sliding' && Math.abs(skater.x - walker.x) < 110;
      if (isClose && !hasJumped) {
        hasJumped = true;
        play(TICK, { jump: true, holdsJump: true });
        play(1.7, { holdsJump: true });
      }
    });
    expect(hasJumped).toBe(true);
    expect(kinds()).not.toContain('hurt skater');
  });
});

describe('a leaper', () => {
  it('jumps out of its pool, higher than an explorer can jump, and falls back in', () => {
    const leaper = new Leaper(POOL);
    let highest = Infinity;
    const terrain = terrainFor(FIRE);
    for (let t = 0; t < 30; t += TICK) {
      leaper.step(TICK, { x: POOL.from - 40, y: 690, isOnGround: true, isFair: true });
      highest = Math.min(highest, leaper.y);
      expect(leaper.x).toBe((POOL.from + POOL.to) / 2);
      expect(leaper.y).toBeLessThan(terrain.groundY(leaper.x));
    }
    expect(690 - highest).toBeGreaterThan(80);
  });

  it('floats at the surface while it is stunned', () => {
    const leaper = new Leaper(POOL);
    watch(leaper, POOL.from - 40, LEAPER.warningSeconds + 0.3);
    leaper.stun(ICE, 4);
    watch(leaper, POOL.from - 40, 2);
    expect(Math.abs(leaper.y - POOL.y)).toBeLessThan(leaper.size);
  });

  it('gives enough time to jump over its pool, right after it has fallen back', () => {
    const { run, walker, put, play, kinds } = startAdventure(FIRE.id, {
      changes: { creatures: [{ kind: 'leaper', pool: 1 }], shards: [] },
    });
    put(POOL.from - 60);
    let before = 'hidden';
    let hasStarted = false;
    play(5, {}, () => {
      const { mood } = run.creatures[0]!;
      if (before === 'leaping' && mood === 'hidden' && !hasStarted) {
        hasStarted = true;
        play(0.25, { direction: 1 });
        play(TICK, { direction: 1, jump: true, holdsJump: true });
        play(0.6, { direction: 1, holdsJump: true });
      }
      before = mood;
    });
    expect(walker.x).toBeGreaterThan(POOL.to);
    expect(kinds().filter((it) => it.startsWith('hurt'))).toEqual([]);
  });
});
