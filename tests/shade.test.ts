import { describe, expect, it } from 'vitest';
import { FLARE, PARASOL, SAIL } from '../src/config/adventureTuning';
import { adventureOf } from '../src/data/adventures';
import { planetById, SOURCES } from '../src/data/planets';
import { findAdventureProblems } from '../src/logic/adventure/check';
import { enduranceIn, FIRST_GEAR } from '../src/logic/adventure/gear';
import { Parasol } from '../src/logic/adventure/parasol';
import { perilAt } from '../src/logic/adventure/peril';
import { TICK } from './helpers';
import { startAdventure } from './playground';

/** TRAPPIST-1 b, where shade is worth more than anything else. */
const PLANET = 'trappist-1b';
/** Nobody around, and nothing falls from the sky. */
const EMPTY = { creatures: [], drizzle: [] };
const start = (changes = {}, stepsDone = 0) => startAdventure(PLANET, { changes: { ...EMPTY, ...changes }, stepsDone });
/** A flat place in the open, far from every roof. */
const OPEN = 2800;

describe('a parasol giant', () => {
  const roams = { from: 2880, to: 3400 };
  const withGiant = () => {
    const it = start({ creatures: [{ kind: 'parasol', roams }], drizzle: [] });
    const giant = it.run.creatures[0];
    if (!(giant instanceof Parasol)) throw new Error('This is not a giant.');
    it.play(TICK);
    return { ...it, giant };
  };
  /** Whether the suit feels shade right below its hat. */
  const isShadyBelow = ({ run, terrain, giant }: ReturnType<typeof withGiant>): boolean =>
    run.placeAt(giant.x, terrain.groundY(giant.x)) === 'safe';

  it('strolls from one end of its place to the other', () => {
    const { giant, play } = withGiant();
    const seen: number[] = [];
    play(30, {}, () => seen.push(giant.x));
    expect(Math.min(...seen)).toBe(roams.from);
    expect(Math.max(...seen)).toBe(roams.to);
  });

  it('is slow enough to walk along with', () => {
    const { body } = withGiant();
    expect(PARASOL.speed).toBeLessThan(body.walkSpeed / 2);
  });

  it('gives shade that moves along, for the suit and against flares', () => {
    const it = withGiant();
    const { run, giant, terrain, play } = it;
    play(3);
    for (let i = 0; i < 5; i++) {
      play(2);
      expect(isShadyBelow(it)).toBe(true);
      expect(run.isCovered(giant.x, terrain.groundY(giant.x))).toBe(true);
    }
    const beside = giant.x + PARASOL.hat;
    expect(run.placeAt(beside, terrain.groundY(beside))).toBe('harsh');
  });

  it('hurts nobody', () => {
    const { giant, put, play, kinds } = withGiant();
    for (let i = 0; i < 10; i++) {
      put(giant.x);
      play(0.5);
    }
    expect(kinds().filter((it) => it.startsWith('hurt'))).toEqual([]);
  });

  it('closes its hat after a pulse, and opens it again', () => {
    const it = withGiant();
    const { giant, put, play } = it;
    put(giant.x);
    play(TICK, { pulse: true });
    play(PARASOL.foldSeconds);
    expect(giant.mood).toBe('stunned');
    expect(isShadyBelow(it)).toBe(false);
    play(giant.stunnedFor + PARASOL.foldSeconds + 0.1);
    expect(isShadyBelow(it)).toBe(true);
  });

  it('is imagined, so its shade is gone in Reality View', () => {
    const it = withGiant();
    const { run, giant, terrain, play } = it;
    play(TICK, { isHonest: true });
    expect(isShadyBelow(it)).toBe(false);
    expect(run.isCovered(giant.x, terrain.groundY(giant.x))).toBe(false);
    play(TICK);
    expect(isShadyBelow(it)).toBe(true);
  });

  it('is the closest shade for somebody next to it', () => {
    const { run, giant } = withGiant();
    const x = giant.x - PARASOL.hat;
    expect(run.wayToShade(x)).toBeGreaterThan(0);
    expect(run.wayToShade(x)).toBeLessThan(PARASOL.hat);
    expect(run.wayToShade(giant.x)).toBe(0);
  });
});

describe('the big sail', () => {
  /** Right after the launch. */
  const launched = () => {
    const it = start({}, 1);
    const { run, put, terrain } = it;
    const step = run.mission.step;
    if (step?.do !== 'use') throw new Error('There is no launcher.');
    put(step.at.x);
    run.useMachine();
    const plan = run.mission.sail!;
    const goal = run.goalFrom(step.at.x)!.x;
    /** Stands in the middle of its shadow, wherever that is. */
    const follow = (): void => put(run.sail.x ?? step.at.x);
    return { ...it, plan, goal, follow, ground: (x: number) => terrain.groundY(x) };
  };

  it('comes with a flare that does not end', () => {
    const { run, play, follow } = launched();
    play(10, {}, follow);
    expect(run.flares!.stage).toBe('here');
    expect(run.isFlaring).toBe(true);
    expect(perilAt(run, run.sail.x!, 0)).toBeUndefined();
    expect(perilAt(run, OPEN, 740)).toBe('flare');
  });

  it('waits a moment, and then flies to the goal', () => {
    const { run, play, follow, goal, plan } = launched();
    play(SAIL.startSeconds - 0.1, {}, follow);
    const from = run.sail.x!;
    play(1, {}, follow);
    expect(run.sail.x).toBeGreaterThan(from);
    let last = from;
    play((goal - from) / plan.speed + 2, {}, () => {
      last = run.sail.x ?? last;
      follow();
    });
    expect(goal - last).toBeLessThan(plan.width / 2);
    expect(run.mission.isDone).toBe(true);
  });

  it('is slower than somebody who walks', () => {
    const { plan, body } = launched();
    expect(plan.speed * (1 + SAIL.eagerness)).toBeLessThan(body.walkSpeed);
  });

  it('protects whoever stays in its shadow, and nobody else', () => {
    const inside = launched();
    inside.play(12, {}, inside.follow);
    expect(inside.kinds()).not.toContain('hurt flare');

    const ahead = launched();
    ahead.put(4800);
    ahead.play(4);
    expect(ahead.kinds()).toContain('hurt flare');
  });

  it('waits for the slow ones', () => {
    const { run, play, walker, plan } = launched();
    const start = walker.x;
    play(20);
    expect(run.sail.shade!.from - start).toBeLessThan(SAIL.waitsAt + 5);
    expect(run.sail.x! - start).toBeGreaterThan(plan.width / 2);
  });

  it('starts again for somebody who has to start again', () => {
    const { run, play, put, kinds } = launched();
    put(4800);
    play(40);
    expect(kinds().some((it) => it.startsWith('down'))).toBe(true);
    run.restart();
    play(TICK);
    expect(run.sail.x === undefined || run.sail.x < 4300).toBe(true);
  });

  it('is imagined, like everything that flies here', () => {
    const { run, ground, play } = launched();
    const at = run.sail.x ?? 4170;
    play(1, { isHonest: true });
    expect(run.movingShades(ground(at))).toEqual([]);
  });
});

describe('the heat', () => {
  it('warms up the suit faster, unless you have a heat shield', () => {
    const planet = planetById(PLANET);
    const adventure = adventureOf(PLANET)!;
    const usual = enduranceIn({ ...adventure, heat: 1 }, planet.hazard.kind, FIRST_GEAR);
    expect(enduranceIn(adventure, planet.hazard.kind, FIRST_GEAR)).toBeCloseTo(usual / adventure.heat!);
  });

  it('never leaves you in the open for too long between two roofs', () => {
    const { layout, hazard } = planetById(PLANET);
    const { body } = start();
    const { shipX, shelters } = layout;
    const places = [...shelters, { from: shipX, to: shipX }].sort((a, b) => a.from - b.from);
    const gaps = places.slice(1).map(({ from }, i) => from - places[i]!.to);
    // In calm mode there are no giants to help you.
    for (const gap of gaps) expect(gap / 2 / body.walkSpeed).toBeLessThan(hazard.drainSeconds);
  });
});

describe('small stones from space', () => {
  const { drizzle } = adventureOf(PLANET)!;
  /** The most stones that were in the sky at the same time, while somebody stood here for a while. */
  const mostStonesAt = (x: number): number => {
    const { run, put, play } = start({ drizzle });
    put(x);
    let most = 0;
    play(12, {}, () => (most = Math.max(most, run.skyfall.rocks.length)));
    return most;
  };

  it('fall in some places all day long, and only there', () => {
    expect(mostStonesAt(drizzle![0]!.to - 60)).toBeGreaterThan(0);
    expect(mostStonesAt(OPEN)).toBe(0);
  });
});

describe('the checks for levels with a dangerous star', () => {
  const planet = planetById(PLANET);
  const adventure = adventureOf(PLANET)!;
  const problemsWith = (changes: object): string =>
    findAdventureProblems(planet, { ...adventure, ...changes }, SOURCES).join(' ');

  it('find a sail without a flare, and one that flies the wrong way', () => {
    expect(problemsWith({ flares: undefined })).toContain('no flare to keep away');
    const steps = adventure.mission.steps.map((step) => (step.do === 'reach' ? { ...step, x: 3650 } : step));
    expect(problemsWith({ mission: { ...adventure.mission, steps } })).toContain('flies the wrong way');
  });

  it('find stones that would fall on the ship', () => {
    const { shipX } = planet.layout;
    expect(problemsWith({ drizzle: [{ from: shipX - 50, to: shipX + 50 }] })).toContain('rains stones on the ship');
  });

  it('find a heat that cools', () => {
    expect(problemsWith({ heat: 0.5 })).toContain('faster, not slower');
  });

  it('leave enough time to reach a shade before every flare', () => {
    const { run, terrain, body } = start();
    let farthest = 0;
    for (let x = 100; x < terrain.width - 100; x += 20) farthest = Math.max(farthest, Math.abs(run.wayToShade(x)));
    expect(farthest / body.walkSpeed).toBeLessThan(FLARE.warningSeconds);
  });
});
