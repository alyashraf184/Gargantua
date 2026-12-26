import { describe, expect, it } from 'vitest';
import { BODY, GLASS, GUARDIAN } from '../src/config/adventureTuning';
import { FLY, MOVE } from '../src/config/tuning';
import type { Adventure } from '../src/data/adventure';
import { adventureOf } from '../src/data/adventures';
import { planetById, SOURCES, SYSTEMS } from '../src/data/planets';
import type { Planet } from '../src/data/types';
import { findAdventureProblems } from '../src/logic/adventure/check';
import { gearOf } from '../src/logic/adventure/gear';
import { grainsOf } from '../src/logic/adventure/glassStorm';
import type { GuardianMood } from '../src/logic/adventure/guardian';
import { perilAt } from '../src/logic/adventure/peril';
import { findProblems } from '../src/logic/validate';
import { TICK } from './helpers';
import { startAdventure } from './playground';

/** HD 189733 b, a sky without any ground. */
const PLANET = 'hd-189733-b';
const planet = planetById(PLANET);
const adventure = adventureOf(PLANET)!;
const { first } = adventure.glass!;
const sky = planet.layout.sky!;

/** In the open air, far from any glass and any deck. */
const OPEN = { x: 5700, y: 700 };
/** Right behind the big piece of glass at x 1760. */
const HIDDEN = { x: 2130, y: 600 };
/** The step of the escape, counted from zero. */
const ESCAPE = 3;

const start = (changes: Partial<Adventure> = {}, stepsDone = 0) => {
  const it = startAdventure(PLANET, {
    changes: { creatures: [], shards: [], guardian: undefined, winds: [], ...changes },
    stepsDone,
  });
  const fly = ({ x, y }: { x: number; y: number }): void => {
    it.put(x, y);
    it.walker.standingOn = null;
  };
  return { ...it, fly };
};

/** Plays until right after the storm of glass has begun. */
function storming(changes: Partial<Adventure> = {}) {
  const it = start(changes);
  it.play(first + GLASS.warningSeconds + TICK * 3);
  expect(it.run.glass?.rhythm.stage).toBe('here');
  return it;
}

describe('flying', () => {
  it('needs no strength: whoever lets go of all keys stays where they are', () => {
    const { walker, fly, play } = start();
    fly(OPEN);
    play(5);
    expect(walker.y).toBeCloseTo(OPEN.y, 0);
    expect(walker.x).toBeCloseTo(OPEN.x, 0);
  });

  it('goes up, down and to both sides', () => {
    const { walker, fly, play } = start();
    const wayWith = (keys: Parameters<typeof play>[1]): [number, number] => {
      fly(OPEN);
      play(1, keys);
      return [Math.sign(Math.round(walker.x - OPEN.x)), Math.sign(Math.round(walker.y - OPEN.y))];
    };
    expect(wayWith({ holdsJump: true })).toEqual([0, -1]);
    expect(wayWith({ dives: true })).toEqual([0, 1]);
    expect(wayWith({ direction: 1 })).toEqual([1, 0]);
    expect(wayWith({ direction: -1 })).toEqual([-1, 0]);
  });

  it('begins and ends on a deck', () => {
    const { walker, terrain, put, play } = start();
    const deck = terrain.groundY(planet.layout.shipX);
    put(planet.layout.shipX + 100);
    play(0.2);
    expect(walker.standingOn).not.toBeNull();
    play(TICK, { jump: true, holdsJump: true });
    play(0.8, { holdsJump: true });
    expect(walker.standingOn).toBeNull();
    expect(walker.y).toBeLessThan(deck - 80);
    play(3, { dives: true });
    expect(walker.standingOn).not.toBeNull();
    expect(walker.y).toBeCloseTo(deck, 0);
  });

  it('puts your feet on a deck, not into it, when you drift against its edge', () => {
    const { walker, fly, play } = start();
    const deck = planet.layout.blocks!.find(({ isDeck, x }) => isDeck && x === 4600)!;
    for (const depth of [1, 5, MOVE.stepUp]) {
      fly({ x: deck.x - 40, y: deck.y + depth });
      play(1, { direction: 1 });
      expect(walker.standingOn, String(depth)).not.toBeNull();
      expect(walker.y).toBe(deck.y);
    }
    fly({ x: deck.x - 40, y: deck.y + MOVE.stepUp + 4 });
    play(1, { direction: 1 });
    expect(walker.x).toBeLessThanOrEqual(deck.x - MOVE.bodyHalfWidth);
  });

  it('never leaves the sky, neither above nor below', () => {
    const { run, walker, fly, play } = start();
    fly(OPEN);
    play(8, { holdsJump: true });
    expect(walker.y).toBeGreaterThanOrEqual(sky.top - 1);
    play(12, { dives: true }, () => run.vitals.protect(2));
    expect(walker.y).toBeLessThan(planet.layout.height - 40);
    // Down there, the thick air carries everybody up again.
    play(4, {}, () => run.vitals.protect(2));
    expect(walker.y).toBeLessThanOrEqual(sky.bottom + FLY.riseSpeed * TICK);
  });

  it('needs no jetpack: a second press only flies up', () => {
    const it = startAdventure(PLANET, { changes: { creatures: [], guardian: undefined }, gear: gearOf(new Set(['jetpack'])) });
    it.put(OPEN.x, OPEN.y);
    it.walker.standingOn = null;
    it.play(0.3, { jump: true, holdsJump: true });
    expect(it.run.isJetting).toBe(false);
    expect(it.run.vitals.energy).toBe(it.run.vitals.mostEnergy);
  });

  it('wakes the singing stones up in passing, so nobody has to land for a checkpoint', () => {
    const { run, terrain, fly, play } = start();
    const stone = planet.layout.stones[3];
    fly({ x: stone.x - 200, y: terrain.groundY(stone.x) - stone.height - 150 });
    play(2, { direction: 1 });
    expect(run.restartX).toBe(stone.x);
  });

  it('is only comfortable above the heat', () => {
    const { run } = start();
    expect(run.placeAt(OPEN.x, sky.hot - 20)).toBe('safe');
    expect(run.placeAt(OPEN.x, sky.hot + 20)).not.toBe('safe');
  });
});

describe('the storm of glass', () => {
  it('announces itself long before the first line flies', () => {
    const { run, play } = start();
    let warnedAt = 0;
    let flewAt = 0;
    let seconds = 0;
    play(first + GLASS.warningSeconds + 4, {}, () => {
      seconds += TICK;
      if (run.glass?.rhythm.stage === 'warning') warnedAt ||= seconds;
      if (run.glass?.lines.some(({ left }) => left < 0)) flewAt ||= seconds;
    });
    expect(warnedAt).toBeGreaterThan(0);
    expect(flewAt - warnedAt).toBeGreaterThan(GLASS.warningSeconds);
  });

  it('shows every line for a whole second before it hurts', () => {
    const { run, fly, play } = storming();
    const shown = new Map<object, number>();
    fly(OPEN);
    play(GLASS.hereSeconds - 1, {}, () => {
      for (const line of run.glass!.lines) {
        if (line.left > 0) shown.set(line, (shown.get(line) ?? 0) + TICK);
      }
    });
    const [oldest] = shown.values();
    expect(shown.size).toBeGreaterThan(3);
    expect(oldest).toBeGreaterThan(GLASS.signSeconds - TICK * 3);
  });

  it('hits whoever stays in the open, also in Reality View, because it could be real', () => {
    for (const isHonest of [false, true]) {
      const { fly, play, kinds } = storming();
      fly(OPEN);
      play(GLASS.hereSeconds, { isHonest });
      expect(kinds(), `Reality View: ${isHonest}`).toContain('hurt glass');
    }
  });

  it('never hits anybody behind something big', () => {
    const { run, fly, play, kinds } = storming();
    fly(HIDDEN);
    play(GLASS.hereSeconds, {}, () => expect(run.glass?.covers(HIDDEN.x, HIDDEN.y)).toBe(true));
    expect(kinds()).not.toContain('hurt glass');
  });

  it('pushes to the right, but not behind something big', () => {
    const { run, walker, fly, play } = storming();
    play(GLASS.swellSeconds);
    expect(run.glass?.pushAt(OPEN.x, OPEN.y)).toBeCloseTo(adventure.glass!.push, 0);
    expect(run.glass?.pushAt(HIDDEN.x, HIDDEN.y)).toBe(0);
    fly(OPEN);
    play(1, {}, () => run.vitals.protect(2));
    expect(walker.x).toBeGreaterThan(OPEN.x + 30);
  });

  it('is never faster than you: everybody can fly against the wind', () => {
    expect(adventure.glass!.push).toBeLessThan(FLY.across * 0.6);
  });

  it('ends every line at the first thing in its way', () => {
    const { run, fly, play } = storming();
    const [block] = planet.layout.blocks!.filter(({ x }) => x === 1760);
    fly({ x: block.x - 60, y: block.y + 200 });
    play(GLASS.hereSeconds - 1, {}, () => {
      run.vitals.protect(2);
      for (const { y, to } of run.glass!.lines) {
        if (y > block.y && y < block.y + block.height) expect(to).toBeLessThanOrEqual(block.x);
      }
    });
  });

  it('tells you what to do, and says when you are safe', () => {
    const { run } = storming();
    expect(perilAt(run, OPEN.x, OPEN.y)).toBe('glass');
    expect(perilAt(run, HIDDEN.x, HIDDEN.y)).toBe('hidden-from-glass');
  });

  it('leaves you in peace for a while after you wake up', () => {
    const { run } = storming();
    run.restart();
    expect(run.glass?.rhythm.stage).toBe('quiet');
    expect(run.glass?.rhythm.left).toBeGreaterThanOrEqual(GLASS.quietAfterRestart);
    expect(run.glass?.lines).toEqual([]);
  });

  it('knows where the first and the last grain of a line are', () => {
    const line = { y: 0, from: 100, to: 900, isReal: true };
    expect(grainsOf({ ...line, left: 0 })).toEqual({ head: 100, tail: 100 - GLASS.length });
    expect(grainsOf({ ...line, left: -0.1 }).head).toBeCloseTo(100 + GLASS.speed * 0.1);
  });
});

describe('the escape through the glass', () => {
  it('does not end before you are there, and then everything is quiet', () => {
    const { run, fly, play } = start({}, ESCAPE);
    const last = adventure.mission.steps[ESCAPE];
    if (last.do !== 'reach') throw new Error('The last step is not an escape.');
    fly({ x: 6700, y: 500 });
    play(GLASS.hereSeconds * 2, {}, () => {
      expect(run.glass?.rhythm.stage).toBe('here');
      run.vitals.protect(2);
      if (run.chase) run.chase.front = 0;
    });
    fly({ x: last.x, y: 500 });
    play(1);
    expect(run.isEscaping).toBe(false);
    expect(run.glass?.rhythm.stage).toBe('quiet');
  });

  it('can be won by flying: you are faster than the wall', () => {
    const last = adventure.mission.steps[ESCAPE];
    if (last.do !== 'reach' || !last.chase) throw new Error('Nothing comes after you.');
    expect(last.chase.speed).toBeLessThan(FLY.across * 0.8);
  });
});

describe('the storm eel', () => {
  const meet = () => {
    const it = start({ guardian: { ...adventure.guardian!, rounds: [['dash']] }, glass: undefined }, 1);
    const guardian = it.run.guardian!;
    const until = (mood: GuardianMood, keys = {}): void => {
      for (let t = 0; t < 30 && guardian.mood !== mood; t += TICK) it.play(TICK, keys);
      expect(guardian.mood).toBe(mood);
    };
    it.fly({ x: guardian.plan.home - 350, y: guardian.plan.floats! });
    until('stalking');
    return { ...it, guardian, until };
  };

  it('hits whoever stays in her way', () => {
    const { until, kinds } = meet();
    until('dizzy');
    expect(kinds()).toContain('hurt guardian');
  });

  it('shows her way before she comes, and does not change it any more', () => {
    const { guardian, play, until } = meet();
    const lanes: number[] = [];
    for (let t = 0; t < 4 && guardian.mood !== 'dashing'; t += TICK) {
      play(TICK, { holdsJump: true });
      if (guardian.lane !== undefined) lanes.push(guardian.lane);
    }
    until('dizzy', { holdsJump: true });
    expect(lanes.length * TICK).toBeGreaterThan(GUARDIAN.lockSeconds * 0.9);
    expect(new Set(lanes).size).toBe(1);
  });

  it('never notices who gets out of her way in time', () => {
    const { guardian, play, until, kinds } = meet();
    while (guardian.lane === undefined) play(TICK);
    // A person needs a moment to react.
    play(0.2);
    until('dizzy', { holdsJump: true });
    expect(kinds()).not.toContain('hurt guardian');
  });

  it('is easy to outrun: up is quicker than her line is thick', () => {
    const way = GUARDIAN.dashThickness + BODY.height;
    expect(way / FLY.up).toBeLessThan(GUARDIAN.lockSeconds - 0.2);
  });
});

describe('the checks for a sky', () => {
  const problemsWith = (changes: Partial<Adventure>): string =>
    findAdventureProblems(planet, { ...adventure, ...changes }, SOURCES).join();
  const layoutProblems = (changes: Partial<Planet['layout']>): string =>
    findProblems({
      planets: [{ ...planet, layout: { ...planet.layout, ...changes } }],
      systems: SYSTEMS,
      sources: SOURCES,
    }).join();

  it('are happy with the real one', () => {
    expect(problemsWith({})).toBe('');
    expect(layoutProblems({})).toBe('');
  });

  it('notice glass that blows from the wrong side', () => {
    expect(problemsWith({ glass: { ...adventure.glass!, push: -100 } })).toContain('to the right');
  });

  it('notice a guardian with nothing to float on', () => {
    expect(problemsWith({ guardian: { ...adventure.guardian!, floats: undefined } })).toContain('floats');
  });

  it('notice a sky that is upside down', () => {
    expect(layoutProblems({ sky: { top: 900, hot: 300, bottom: 1500 } })).toContain('upside down');
  });
});
