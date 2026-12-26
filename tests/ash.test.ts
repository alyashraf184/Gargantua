import { describe, expect, it } from 'vitest';
import { ERUPTION, GUARDIAN, SKYFALL, UPDRAFT } from '../src/config/adventureTuning';
import type { Adventure } from '../src/data/adventure';
import { adventureOf } from '../src/data/adventures';
import { planetById, SOURCES } from '../src/data/planets';
import { findAdventureProblems } from '../src/logic/adventure/check';
import type { GuardianMood } from '../src/logic/adventure/guardian';
import { perilAt } from '../src/logic/adventure/peril';
import { Skyfall, type FallingRock } from '../src/logic/adventure/skyfall';
import { Terrain } from '../src/logic/terrain';
import { TICK } from './helpers';
import { fixed, startAdventure } from './playground';

/** LP 791-18 d, where a volcano sets the rhythm. */
const PLANET = 'lp-791-18-d';
const planet = planetById(PLANET);
const adventure = adventureOf(PLANET)!;
const { first, every } = adventure.volcano!;
const [, chimney] = adventure.updrafts!;

/** Under the open sky, far from any roof. */
const OPEN = 1080;
/** In a cave on the way. */
const ROOF = 1320;
/** On the ground, right below a ledge. */
const BELOW_A_LEDGE = 385;
/** The step of the escape, counted from zero. */
const ESCAPE = 3;

const start = (changes: Partial<Adventure> = {}, stepsDone = 0) =>
  startAdventure(PLANET, { changes: { creatures: [], shards: [], phantoms: [], ...changes }, stepsDone });

/** Plays until right after the volcano has begun to erupt. */
function erupting(stepsDone = 0) {
  const it = start({}, stepsDone);
  it.play(first + ERUPTION.warningSeconds + TICK * 3);
  expect(it.run.volcano?.stage).toBe('here');
  return it;
}

describe('the volcano', () => {
  it('rumbles first, then erupts, and then rests', () => {
    const { run, play } = start();
    const volcano = run.volcano!;
    const stages: [stage: string, seconds: number][] = [];
    let seconds = 0;
    play(first + (every + ERUPTION.warningSeconds + ERUPTION.hereSeconds) * 2, {}, () => {
      seconds += TICK;
      if (stages.at(-1)?.[0] === volcano.stage) return;
      stages.push([volcano.stage, seconds]);
    });
    expect(stages.slice(0, 5).map(([stage]) => stage)).toEqual(['quiet', 'warning', 'here', 'quiet', 'warning']);
    const times = stages.map(([, at]) => at);
    expect(times[2] - times[1]).toBeCloseTo(ERUPTION.warningSeconds, 1);
    expect(times[3] - times[2]).toBeCloseTo(ERUPTION.hereSeconds, 1);
    expect(times[4] - times[3]).toBeCloseTo(every, 1);
  });

  it('tells you what to do, and says when you are safe', () => {
    const { run, terrain } = erupting();
    const perilOn = (x: number): string | undefined => perilAt(run, x, terrain.groundY(x));
    expect(perilOn(OPEN)).toBe('eruption');
    expect(perilOn(ROOF)).toBe('hidden-from-eruption');
    expect(perilOn(BELOW_A_LEDGE)).toBe('hidden-from-eruption');
    expect(perilOn(planet.layout.shipX)).toBe('hidden-from-eruption');
    expect(perilOn(chimney.x)).toBe('hidden-from-eruption');
  });

  it('waits until you are done with the ram', () => {
    const { run, put, play } = start({}, 1);
    put(5000);
    play(1);
    expect(run.guardian?.isAwake).toBe(true);
    play(first + ERUPTION.warningSeconds, {}, () => run.vitals.protect(2));
    expect(run.volcano?.stage).toBe('quiet');
  });

  it('leaves you in peace for a while after you wake up', () => {
    const { run } = erupting();
    run.restart();
    expect(run.volcano?.stage).toBe('quiet');
    expect(run.volcano?.left).toBeGreaterThanOrEqual(ERUPTION.quietAfterRestart);
  });

  it('does not calm down in the escape, and calms down after it', () => {
    const { run, put, play } = start({}, ESCAPE);
    const last = adventure.mission.steps[ESCAPE];
    if (last.do !== 'reach') throw new Error('The last step is not an escape.');
    put(6300);
    play(ERUPTION.hereSeconds, {}, () => {
      expect(run.volcano?.stage).toBe('here');
      expect(run.winds.isHot).toBe(true);
      run.vitals.protect(2);
      if (run.chase) run.chase.front = 0;
    });
    put(last.x);
    play(1);
    expect(run.isEscaping).toBe(false);
    expect(run.volcano?.stage).toBe('quiet');
    expect(run.volcano?.left).toBeLessThan(Infinity);
  });
});

describe('stones with fire inside', () => {
  /** Lets one stone fall on somebody who stands here. */
  const hitAt = (x: number, isHonest = false) => {
    const it = erupting();
    it.put(x);
    it.play(ERUPTION.hereSeconds - 0.5, { isHonest });
    return it.kinds();
  };

  it('fall everywhere under the open sky, and hurt', () => {
    expect(hitAt(OPEN)).toContain('hurt bomb');
  });

  it('could be real, so Reality View does not help', () => {
    expect(hitAt(OPEN, true)).toContain('hurt bomb');
  });

  it('never hit anybody below a roof or a ledge, in a chimney, or at the ship', () => {
    for (const x of [ROOF, BELOW_A_LEDGE, planet.layout.shipX, chimney.x]) {
      expect(hitAt(x), String(x)).not.toContain('hurt bomb');
    }
  });

  it('land on the first thing in their way', () => {
    const terrain = new Terrain(planet.layout);
    // The highest of those that hang above each other.
    const [, , ledge] = planet.layout.ledges;
    const middle = ledge.x + ledge.width / 2;
    const skyfall = new Skyfall(terrain, [], fixed(1));
    let rock: FallingRock | undefined;
    for (let t = 0; t < 20 && !rock; t += TICK) {
      const where = [{ from: ledge.x, to: ledge.x + ledge.width }];
      [rock] = skyfall.step(TICK, { where }, { x: middle, vx: 0 });
    }
    expect(rock?.y).toBe(ledge.y);
    expect(skyfall.hits(rock!, rock!.x, ledge.y)).toBe(true);
    expect(skyfall.hits(rock!, rock!.x, terrain.groundY(rock!.x))).toBe(false);
  });

  it('are only imagined when the ram makes them fall', () => {
    const { run, put, play } = start({ guardian: { ...adventure.guardian!, rounds: [['rain']] } }, 1);
    const seen: boolean[] = [];
    put(5000);
    play(12, { isHonest: true }, () => seen.push(...run.skyfall.rocks.map(({ isReal }) => isReal)));
    expect(seen.length).toBeGreaterThan(0);
    expect(seen).not.toContain(true);
  });
});

describe('the chimneys', () => {
  it('lift you only while the volcano is awake', () => {
    const { run, play } = start();
    const lift = (): number => run.winds.liftAt(chimney.x, 700);
    play(first - 1);
    expect(lift()).toBe(0);
    play(1.5);
    expect(run.volcano?.stage).toBe('warning');
    expect(lift()).toBeCloseTo(UPDRAFT.speed, 0);
    play(ERUPTION.warningSeconds + ERUPTION.hereSeconds);
    expect(run.volcano?.stage).toBe('quiet');
    expect(lift()).toBe(0);
  });

  it('carry you all the way up to the horn', () => {
    const { walker, put, play } = erupting();
    put(chimney.x);
    let highest = walker.y;
    play(4, { holdsJump: true, jump: true }, () => (highest = Math.min(highest, walker.y)));
    expect(highest).toBeLessThan(400);
  });
});

describe('the ash ram', () => {
  const meet = () => {
    const it = start({ guardian: { ...adventure.guardian!, rounds: [['charge']] } }, 1);
    const guardian = it.run.guardian!;
    const until = (mood: GuardianMood, keys = {}): void => {
      for (let t = 0; t < 30 && guardian.mood !== mood; t += TICK) it.play(TICK, keys);
      expect(guardian.mood).toBe(mood);
    };
    it.put(4900);
    until('charging');
    return { ...it, guardian, until };
  };

  it('hits whoever stands in his way', () => {
    const { until, kinds } = meet();
    until('dizzy');
    expect(kinds()).toContain('hurt guardian');
  });

  it('never notices who jumps over him', () => {
    const { guardian, walker, play, until, kinds } = meet();
    const isNear = (): boolean => Math.abs(guardian.x - walker.x) < GUARDIAN.halfWidth + GUARDIAN.chargeSpeed * 0.3;
    while (!isNear()) play(TICK);
    play(TICK, { jump: true, holdsJump: true });
    until('dizzy', { holdsJump: true });
    expect(kinds()).not.toContain('hurt guardian');
  });
});

describe('the checks for volcanoes', () => {
  const problemsWith = (changes: Partial<Adventure>): string[] =>
    findAdventureProblems(planet, { ...adventure, ...changes }, SOURCES);

  it('are happy with the real one', () => {
    expect(problemsWith({})).toEqual([]);
  });

  it('notice chimneys without a volcano', () => {
    expect(problemsWith({ volcano: undefined }).join()).toContain('chimney');
  });

  it('give a stone more than enough time to be seen', () => {
    expect(SKYFALL.warningSeconds).toBeGreaterThanOrEqual(1);
    expect(ERUPTION.warningSeconds).toBeGreaterThanOrEqual(4);
  });
});
