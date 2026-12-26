import { describe, expect, it } from 'vitest';
import { BRITTLE, GEYSER, HEARTS, LAVA } from '../src/config/adventureTuning';
import { planetById } from '../src/data/planets';
import { gearOf } from '../src/logic/adventure/gear';
import { TICK } from './helpers';
import { startAdventure } from './playground';

/** Only the part of an adventure that a test is about. */
const PEACEFUL = { shards: [], creatures: [], winds: [], flares: undefined, guardian: undefined };

describe('thin ice', () => {
  const ICE = 'trappist-1h';
  function startOnIce() {
    const game = startAdventure(ICE, { changes: { ...PEACEFUL, geysers: [] } });
    const slab = game.run.brittle.slabs[0]!;
    const first = game.terrain.ledges.length - game.run.brittle.slabs.length;
    game.put(slab.ledge.x + slab.ledge.width / 2, slab.ledge.y);
    game.walker.standingOn = first;
    return { ...game, slab, first };
  }

  it('cracks under your boots, holds for a moment, and falls', () => {
    const { play, kinds, walker, slab } = startOnIce();
    play(BRITTLE.holdSeconds - 0.1);
    expect(kinds()).toEqual(['brittle cracks']);
    expect(walker.y).toBe(slab.ledge.y);
    play(0.3);
    expect(kinds()).toEqual(['brittle cracks', 'brittle breaks']);
    expect(walker.y).toBeGreaterThan(slab.ledge.y);
  });

  it('grows back, and leaves the other platforms alone', () => {
    const { play, slab, first, terrain, run } = startOnIce();
    play(BRITTLE.holdSeconds + 0.1);
    expect([...terrain.goneLedges]).toEqual([first]);
    play(BRITTLE.goneSeconds);
    expect(terrain.goneLedges.size).toBe(0);
    expect(slab.goneFor).toBeUndefined();
    expect(run.brittle.slabs.every((it) => it.crackingFor === undefined)).toBe(true);
  });

  it('is not there in Reality View, because it is imagined', () => {
    const { play, walker, slab, terrain, run } = startOnIce();
    play(0.5, { isHonest: true });
    expect(walker.y).toBeGreaterThan(slab.ledge.y);
    for (let i = 0; i < run.brittle.slabs.length; i++) {
      expect(terrain.goneLedges.has(terrain.ledges.length - 1 - i)).toBe(true);
    }
    play(5);
    expect(terrain.goneLedges.size).toBe(0);
  });

  it('is whole again when you wake up', () => {
    const { play, run, terrain } = startOnIce();
    play(BRITTLE.holdSeconds + 0.1);
    run.restart();
    expect(terrain.goneLedges.size).toBe(0);
  });

  it('has no gap between two platforms of a bridge that a boot falls through', () => {
    const { adventure, terrain, walker, put, play } = startAdventure(ICE, { changes: PEACEFUL });
    const bridge = adventure.brittle!.filter(({ y }) => y === 950);
    expect(bridge).toHaveLength(4);
    put(bridge[0]!.x - 60);
    // Somebody who walks across without stopping gets to the other side.
    let lowest = 0;
    play(3, { direction: 1 }, () => (lowest = Math.max(lowest, walker.x < 5240 ? walker.y : 0)));
    expect(walker.x).toBeGreaterThan(5240);
    expect(lowest).toBeLessThan(955);
    expect(terrain.groundY(5065)).toBe(1130);
  });
});

describe('geysers', () => {
  const start = () => startAdventure('trappist-1h', { changes: { ...PEACEFUL, brittle: [] } });

  it('bubble before they spray, every time', () => {
    const { play, events } = start();
    play(40);
    for (const x of [860, 1725, 5972]) {
      const news = events.flatMap((it) => (it.kind === 'geyser' && it.x === x ? [it.what] : []));
      expect(news.length).toBeGreaterThan(8);
      expect(news.every((what, i) => what === (i % 2 === 0 ? 'bubbles' : 'sprays'))).toBe(true);
    }
  });

  it('throw everybody equally high, once per spray', () => {
    const { adventure, terrain, walker, put, play, kinds } = start();
    for (const { x, height } of adventure.geysers!) {
      for (const beside of [-20, 0, 30]) {
        put(x + beside);
        let highest = Infinity;
        const before = kinds().length;
        play(9, {}, () => (highest = Math.min(highest, walker.y)));
        const thrown = kinds().slice(before).filter((it) => it === 'geyser throws').length;
        expect(terrain.groundY(x) - highest).toBeGreaterThan(height * 0.97);
        expect(terrain.groundY(x) - highest).toBeLessThan(height * 1.03);
        expect(thrown).toBeLessThanOrEqual(2);
      }
    }
  });

  it('do nothing to somebody next to them, or in Reality View', () => {
    const { adventure, walker, put, play, kinds, run } = start();
    const { x } = adventure.geysers![0]!;
    put(x + GEYSER.reach + 5);
    play(12);
    put(x);
    for (let i = 0; i < 12; i++) {
      run.vitals.energy = 100;
      play(1, { isHonest: true });
    }
    expect(kinds()).not.toContain('geyser throws');
    expect(walker.standingOn).toBe('ground');
  });
});

describe('lava', () => {
  const HOT = planetById('55-cancri-e');
  const start = (stepsDone = 0) =>
    startAdventure(HOT.id, { changes: { ...PEACEFUL, brittle: [] }, stepsDone, gear: gearOf(new Set(['heat-shield'])) });
  const pool = HOT.layout.pools[1]!;
  const middle = (pool.from + pool.to) / 2;

  it('costs a heart and throws you up, so that you can get out', () => {
    const { walker, run, put, play, kinds } = start();
    put(middle);
    play(0.1);
    expect(kinds()).toEqual(['hurt lava']);
    expect(walker.vy).toBeLessThan(-LAVA.throwSpeed / 2);
    expect(run.vitals.hearts).toBe(HEARTS.atStart - 1);
    play(0.6, { direction: 1 });
    expect(walker.x).toBeGreaterThan(pool.to);
    expect(walker.y).toBeCloseTo(690, 0);
    expect(run.vitals.hearts).toBe(HEARTS.atStart - 1);
  });

  it('can be jumped over', () => {
    const { walker, run, put, play } = start();
    put(pool.from - 40);
    play(0.2, { direction: 1 });
    play(TICK, { direction: 1, jump: true, holdsJump: true });
    play(0.6, { direction: 1, holdsJump: true });
    expect(walker.x).toBeGreaterThan(pool.to);
    expect(run.vitals.hearts).toBe(HEARTS.atStart);
  });

  it('hurts nobody in Reality View', () => {
    const { put, play, kinds } = start();
    put(middle);
    play(3, { isHonest: true });
    expect(kinds()).toEqual([]);
  });

  it('floods the land once the pump runs, but never the lookout, and sinks again', () => {
    const { adventure, run, put, play } = start(2);
    const step = adventure.mission.steps[2]!;
    if (step.do !== 'reach' || !step.flood) throw new Error('This step should have a flood.');
    const { from, to, seconds } = step.flood;
    put(480);
    play(TICK);
    expect(run.lava.level).toBeCloseTo(from, 0);
    play(seconds / 2);
    expect(run.lava.level).toBeCloseTo((from + to) / 2, 0);
    run.vitals.hearts = 100;
    play(seconds);
    expect(run.lava.level).toBe(to);
    // The lookout is high above it. Whoever gets there stays dry.
    run.vitals.hearts = HEARTS.atStart;
    put(step.x, step.y);
    play(TICK);
    expect(run.mission.done).toBe(3);
    play(20);
    expect(run.lava.level).toBeUndefined();
  });

  it('starts all over when you wake up', () => {
    const { run, play } = start(2);
    play(4);
    run.restart();
    expect(run.lava.level).toBeUndefined();
    expect(run.restartX).toBe(3790);
  });
});
