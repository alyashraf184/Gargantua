import { describe, expect, it } from 'vitest';
import { FLIGHT_FLARE, FLIGHT, SOFT_START } from '../src/config/flightTuning';
import type { FlightPart } from '../src/data/flight';
import { flightOf } from '../src/data/flights';
import { PLANETS } from '../src/data/planets';
import { courseOf } from '../src/flight/courseOf';
import { ShardRow } from '../src/logic/adventure/shardRow';
import { shardId, stepId } from '../src/logic/adventure/saved';
import { flightMood } from '../src/logic/flight/flightMood';
import { closedWayAhead, flightPrompt, type PilotPractice } from '../src/logic/flight/flightPrompts';
import { FlightRun, type FlightKeys } from '../src/logic/flight/flightRun';
import { needsPilot } from '../src/logic/flight/needsPilot';
import {
  earnsFlightMedal,
  flightId,
  flightMedalId,
  flightShardId,
  flightShardsFound,
  landingId,
  SHARDS_PER_FLIGHT,
  wasFlown,
  wasLandedOn,
} from '../src/logic/flight/saved';
import { SoftStart } from '../src/logic/flight/softStart';
import { DEFAULT_SETTINGS } from '../src/logic/settings';
import { stoneId } from '../src/logic/stones';

/** Everything around a flight: hints, music, and what is saved. */

const TICK = 1 / FLIGHT.ticksPerSecond;
const NO_KEYS: FlightKeys = { across: 0, upDown: 0, pulse: false, isHonest: false };
const KNOWS_NOTHING: PilotPractice = { steered: false, sped: false, usedPulse: false, usedReality: false };
const KNOWS_ALL: PilotPractice = { steered: true, sped: true, usedPulse: true, usedReality: true };

function start(...parts: FlightPart[]) {
  const legs = [{ radio: 'One.', parts }, { radio: 'Two.', parts: [] }];
  const run = new FlightRun(courseOf({ title: 'Test', pace: 1, legs, arrival: 'There.', notes: [] }));
  const goTo = (x: number, y = 360): void => {
    run.distance = x - FLIGHT.startX;
    Object.assign(run.ship, { x: FLIGHT.startX, y, vx: 0, vy: 0 });
    for (const part of [run.rocks, run.comets, run.jellies, run.flares]) part.reset(run.distance);
    run.tick(NO_KEYS, TICK);
  };
  const wait = (seconds: number): void => {
    for (let t = 0; t < seconds; t += TICK) run.tick(NO_KEYS, TICK);
  };
  return { run, goTo, wait };
}

describe('hints during a flight', () => {
  it('begin with the keys, and then only come when they help', () => {
    const { run } = start();
    expect(flightPrompt(run, KNOWS_NOTHING, false)?.keys).toEqual(['W', 'A', 'S', 'D']);
    expect(flightPrompt(run, { ...KNOWS_NOTHING, steered: true }, false)).toBeNull();
  });

  it('say once how to fly faster, when there is room for it', () => {
    const { run, goTo } = start({ kind: 'rocks', length: 4000, density: 0, sizes: ['small'] });
    const practice = { ...KNOWS_NOTHING, steered: true };
    goTo(2400);
    expect(flightPrompt(run, practice, false)).toMatchObject({ keys: ['D'], text: expect.stringContaining('faster') });
    expect(flightPrompt(run, { ...practice, sped: true }, false)).toBeNull();
  });

  it.each([
    ['crumbs', 'pulse', 'F', 'usedPulse'],
    ['wall', 'reality', 'R', 'usedReality'],
  ] as const)('show the right key in front of %s, until it was used once', (kind, opensWith, key, lesson) => {
    const { run, goTo } = start({ kind });
    const { x } = run.course.rocks[0];
    const practice = { ...KNOWS_NOTHING, steered: true };
    goTo(x - 1_100);
    expect(closedWayAhead(run)).toBeUndefined();
    expect(flightPrompt(run, practice, false)).toBeNull();
    goTo(x - 300);
    expect(closedWayAhead(run)).toBe(opensWith);
    expect(flightPrompt(run, practice, false)?.keys).toEqual([key]);
    expect(flightPrompt(run, { ...practice, [lesson]: true }, false)).toBeNull();
  });

  it('are quiet as soon as the way is open', () => {
    const { run, goTo } = start({ kind: 'crumbs' });
    goTo(run.course.rocks[0].x - 300);
    for (const rock of run.rocks.all) rock.isBroken = true;
    expect(closedWayAhead(run)).toBeUndefined();
  });

  it('always warn of a flare, and tell you when you are safe', () => {
    const { run, goTo, wait } = start({ kind: 'flare' });
    goTo(run.course.flares[0].at + FLIGHT.startX - 2);
    wait(FLIGHT_FLARE.warningSeconds - 0.3);
    run.ship.y = 360;
    expect(flightPrompt(run, KNOWS_ALL, false)?.text).toContain('Hide');
    run.ship.y = run.course.wayAt(run.distance + run.ship.x);
    expect(flightPrompt(run, KNOWS_ALL, false)?.text).toContain('Stay in the shade');
    // A flare is real, but the rock in front of it is not.
    expect(flightPrompt(run, KNOWS_ALL, true)?.text).toContain('Hide');
  });
});

describe('what the music knows about a flight', () => {
  it('grows with every singing stone', () => {
    const { run, goTo } = start({ kind: 'rocks', length: 3_000, density: 0, sizes: ['small'] });
    const [beacon] = run.course.beacons;
    expect(flightMood(run)).toMatchObject({ discoveries: 0, stones: 0, hint: 0, isInDanger: false });
    goTo(beacon.x - 800);
    expect(flightMood(run).hint).toBeGreaterThan(0.3);
    goTo(beacon.x);
    run.tick(NO_KEYS, TICK);
    expect(flightMood(run)).toMatchObject({ discoveries: 0.2, stones: 1, hint: 0 });
  });

  it('slows down with the ship, and hears danger', () => {
    const { run, goTo, wait } = start({ kind: 'flare' });
    goTo(1_200);
    expect(flightMood(run)).toMatchObject({ pace: 1, isInDanger: false });
    goTo(run.course.flares[0].at + FLIGHT.startX - 2);
    wait(FLIGHT_FLARE.warningSeconds - 0.3);
    expect(flightMood(run)).toMatchObject({ isInDanger: true });
    expect(flightMood(run).pace).toBeLessThan(0.6);
  });

  it('gets worried about the last plate', () => {
    const { run } = start();
    run.vitals.hearts = 1;
    expect(flightMood(run).isInDanger).toBe(true);
  });

  it('gets news in a few steps only', () => {
    const { run, goTo } = start({ kind: 'rocks', length: 3_000, density: 0, sizes: ['small'] });
    const hints = new Set<number>();
    for (let x = 400; x < run.course.length; x += 50) {
      goTo(x);
      hints.add(flightMood(run).hint);
    }
    expect(hints.size).toBeGreaterThan(3);
    expect(hints.size).toBeLessThanOrEqual(6);
  });
});

describe('who flies the ship', () => {
  it('is you, unless you want a break or a calm game', () => {
    for (const { id } of PLANETS) {
      const hasFlight = flightOf(id) !== undefined;
      expect(needsPilot(id, DEFAULT_SETTINGS)).toBe(hasFlight);
      expect(needsPilot(id, { ...DEFAULT_SETTINGS, autoLand: true })).toBe(false);
      expect(needsPilot(id, { ...DEFAULT_SETTINGS, calmMode: true })).toBe(false);
    }
    expect(needsPilot('somewhere-else', DEFAULT_SETTINGS)).toBe(false);
  });
});

describe('what is saved about a flight', () => {
  const [first, second] = PLANETS;

  it('has a name of its own for every shard, on the way and on the ground', () => {
    const names = PLANETS.flatMap(({ id }) => [
      flightId(id),
      flightMedalId(id),
      landingId(id),
      ...Array.from({ length: SHARDS_PER_FLIGHT }, (_, index) => flightShardId(id, index)),
      ...Array.from({ length: 30 }, (_, index) => shardId(id, index)),
    ]);
    expect(new Set(names).size).toBe(names.length);
  });

  it('finds the shards again, and never mixes up two planets', () => {
    const saved = new Set([flightShardId(first.id, 0), flightShardId(first.id, 5), flightShardId(second.id, 2), shardId(first.id, 1)]);
    expect(flightShardsFound(first, saved)).toEqual([0, 5]);
    expect(flightShardsFound(second, saved)).toEqual([2]);
  });

  it('knows which way was flown before', () => {
    const steps = new Set([flightId(first.id)]);
    expect(wasFlown(first, steps)).toBe(true);
    expect(wasFlown(second, steps)).toBe(false);
  });
});

describe('the medal of a flight', () => {
  it('needs a whole hull and every shard', () => {
    expect(earnsFlightMedal(0, SHARDS_PER_FLIGHT)).toBe(true);
    expect(earnsFlightMedal(1, SHARDS_PER_FLIGHT)).toBe(false);
    expect(earnsFlightMedal(0, SHARDS_PER_FLIGHT - 1)).toBe(false);
  });
});

describe('landing where somebody has landed before', () => {
  const [first, second] = PLANETS;
  const NOTHING = { scans: new Set<string>(), stones: new Set<string>(), shards: new Set<string>(), steps: new Set<string>() };

  it('is known after the first safe landing, only for this planet', () => {
    const save = { ...NOTHING, steps: new Set([landingId(first.id)]) };
    expect(wasLandedOn(first, NOTHING)).toBe(false);
    expect(wasLandedOn(first, save)).toBe(true);
    expect(wasLandedOn(second, save)).toBe(false);
  });

  it.each([
    ['scans', first.targets[0].id],
    ['stones', stoneId(first, 0)],
    ['shards', shardId(first.id, 2)],
    ['steps', stepId(first.id, 0)],
  ])('is known in older saves by what was found: %s', (list, name) => {
    const save = { ...NOTHING, [list]: new Set([name]) };
    expect(wasLandedOn(first, save)).toBe(true);
    expect(wasLandedOn(second, save)).toBe(false);
  });

  it('does not count the flight as a landing', () => {
    const steps = new Set([flightId(first.id), flightMedalId(first.id)]);
    expect(wasLandedOn(first, { ...NOTHING, steps, shards: new Set([flightShardId(first.id, 1)]) })).toBe(false);
  });
});

describe('the first moments after a break', () => {
  it('are slow, and then the flight is as quick as before', () => {
    const start = new SoftStart();
    expect(start.step(0.1)).toBe(0.1);
    start.begin();
    const steps: number[] = [];
    let passed = 0;
    while (passed < SOFT_START.seconds) {
      steps.push(start.step(0.01));
      passed += steps[steps.length - 1];
    }
    expect(steps[0]).toBeCloseTo(0.01 * SOFT_START.slowest);
    expect(steps).toEqual([...steps].sort((a, b) => a - b));
    expect(start.step(0.01)).toBe(0.01);
    // Long enough to find the keys, and too short to get boring.
    expect(steps.length * 0.01).toBeGreaterThan(1.5);
    expect(steps.length * 0.01).toBeLessThan(2.5);
  });
});

describe('a row of shards', () => {
  it('sounds higher with every shard, up to a limit', () => {
    const row = new ShardRow();
    const heights = Array.from({ length: 10 }, () => {
      row.step(0.5);
      return row.next();
    });
    expect(heights[0]).toBe(0);
    expect(heights[1]).toBeGreaterThan(0);
    expect(heights).toEqual([...heights].sort((a, b) => a - b));
    expect(heights.at(-1)).toBe(1);
  });

  it('starts again after a pause', () => {
    const row = new ShardRow();
    row.next();
    row.step(1);
    expect(row.next()).toBeGreaterThan(0);
    row.step(10);
    expect(row.next()).toBe(0);
  });
});
