import { describe, expect, it } from 'vitest';
import { ENERGY, HEARTS, PULSE } from '../src/config/adventureTuning';
import { COMET, FLIGHT, FLIGHT_FLARE, HULL, JELLY, NEAR_MISS, ROCKS } from '../src/config/flightTuning';
import type { FlightPart } from '../src/data/flight';
import { flightOf } from '../src/data/flights';
import { PLANETS, SOURCES } from '../src/data/planets';
import { courseOf } from '../src/flight/courseOf';
import { gearOf } from '../src/logic/adventure/gear';
import { gapOnTheWay, rockAt, type Course } from '../src/logic/flight/course';
import { FlightRun, type FlightKeys } from '../src/logic/flight/flightRun';
import { brakeFor, leadAt, paceAt } from '../src/logic/flight/pace';
import { SHARDS_PER_FLIGHT } from '../src/logic/flight/saved';
import { Pilot } from './pilot';
import { fixed } from './playground';

const TICK = 1 / FLIGHT.ticksPerSecond;
const NO_KEYS: FlightKeys = { across: 0, upDown: 0, pulse: false, isHonest: false };

const FLIGHTS = PLANETS.flatMap((planet) => {
  const plan = flightOf(planet.id);
  return plan ? [{ name: `${planet.name}: ${plan.title}`, plan, course: courseOf(plan) }] : [];
});

/** Everything along the way, a few pixels at a time. */
function eachStep(course: Course, look: (x: number, y: number) => void, step = 6): void {
  for (let x = FLIGHT.startX; x < course.length + FLIGHT.startX; x += step) look(x, course.wayAt(x));
}

describe.each(FLIGHTS)('the way: $name', ({ plan, course }) => {
  it('is always free, whatever the dice say', () => {
    for (const rock of course.rocks) {
      if (rock.opensWith) continue;
      expect(gapOnTheWay(rock, course.wayAt, 2), `${rock.size} rock at ${Math.round(rock.x)}`).toBeGreaterThan(30);
    }
  });

  it('stays inside of the picture, and is never too steep for the ship', () => {
    let before = course.wayAt(FLIGHT.startX);
    eachStep(course, (x, y) => {
      expect(y).toBeGreaterThan(FLIGHT.room.top + 20);
      expect(y).toBeLessThan(FLIGHT.room.bottom - 20);
      const climb = (Math.abs(y - before) / 6) * course.speed;
      expect(climb, `at ${x}`).toBeLessThan(FLIGHT.steerSpeed * 0.75);
      before = y;
    });
  });

  it('is the same every time', () => {
    const again = courseOf(plan);
    expect(again.rocks).toEqual(course.rocks);
    expect(again.shards).toEqual(course.shards);
  });

  it('gives a flare enough shade', () => {
    const run = new FlightRun(course);
    for (const { at } of course.flares) {
      run.distance = at;
      for (const part of [run.rocks, run.comets, run.jellies, run.flares]) part.reset(at);
      run.speed = course.speed;
      let burned = 0;
      for (let t = 0; t < FLIGHT_FLARE.warningSeconds + FLIGHT_FLARE.hereSeconds + 0.2; t += TICK) {
        run.ship.y = course.wayAt(run.distance + run.ship.x);
        run.ship.vy = 0;
        run.tick(NO_KEYS, TICK);
        if (run.flares.stage !== 'here') continue;
        burned += TICK;
        expect(run.isInShade(false), `at ${Math.round(run.distance)}`).toBe(true);
      }
      expect(burned).toBeCloseTo(FLIGHT_FLARE.hereSeconds, 1);
    }
    expect(run.vitals.hearts).toBe(HULL.plates);
  });

  it('gives a flare just as much shade to somebody who was fast', () => {
    const run = new FlightRun(course);
    for (const { at } of course.flares) {
      run.restart();
      run.distance = at;
      for (const part of [run.rocks, run.comets, run.jellies, run.flares]) part.reset(at);
      run.ship.x = 640;
      run.speed = course.speed * paceAt(640);
      for (let t = 0; t < FLIGHT_FLARE.warningSeconds + FLIGHT_FLARE.hereSeconds; t += TICK) {
        // Everybody can see the giants, and flies behind the one that is closest.
        const giants = run.rocks.near.filter(({ plan: { size } }) => size === 'giant').map(({ y }) => y);
        const free = course.wayAt(run.distance + run.ship.x);
        run.ship.y = giants.sort((a, b) => Math.abs(a - free) - Math.abs(b - free))[0] ?? free;
        run.vitals.protect(9);
        run.tick(NO_KEYS, TICK);
        if (run.flares.stage === 'here') expect(run.isInShade(false), `at ${Math.round(run.distance)}`).toBe(true);
      }
    }
  });

  it('is closed from top to bottom only where a tool opens it', () => {
    const parts = plan.legs.flatMap((leg) => leg.parts);
    const closing = { crumbs: 'pulse', wall: 'reality' } as const;
    for (const kind of ['crumbs', 'wall'] as const) {
      const count = parts.filter((part) => part.kind === kind).length;
      const rocks = course.rocks.filter((rock) => rock.opensWith === closing[kind]);
      expect(rocks.length > 0).toBe(count > 0);
      for (let y = FLIGHT.room.top; count > 0 && y <= FLIGHT.room.bottom; y += 10) {
        const inTheWay = rocks.filter((rock) => gapOnTheWay({ ...rock, radius: rock.radius * ROCKS.hitShare }, () => y, 2) < 0);
        expect(new Set(inTheWay.map(({ x }) => Math.round(x / 600))).size, `${kind} at ${y}`).toBeGreaterThanOrEqual(1);
      }
    }
  });

  it('has a singing stone between two legs, with nothing around it', () => {
    expect(course.beacons).toHaveLength(plan.legs.length - 1);
    for (const beacon of course.beacons) {
      const closest = Math.min(...course.rocks.map(({ x, radius }) => Math.abs(x - beacon.x) - radius));
      expect(closest).toBeGreaterThan(400);
    }
  });

  it('never lets anybody fly through nothing for long', () => {
    const { rocks, comets, streams, flares, jellies, length, speed } = course;
    const things = [
      FLIGHT.startX,
      ...rocks.map(({ x }) => x),
      ...streams.map(({ from }) => from),
      ...jellies.map(({ x }) => x),
      ...[...comets, ...flares].map(({ at }) => at + FLIGHT.startX),
      length + FLIGHT.startX,
    ].sort((a, b) => a - b);
    const longest = Math.max(...things.slice(1).map((x, i) => (x - things[i]) / speed));
    expect(longest).toBeLessThan(4.5);
  });

  it('has six shards, all of them inside of the picture', () => {
    expect(course.shards).toHaveLength(SHARDS_PER_FLIGHT);
    for (const { y } of course.shards) {
      expect(y).toBeGreaterThan(FLIGHT.room.top);
      expect(y).toBeLessThan(FLIGHT.room.bottom);
    }
  });

  it('never talks for long', () => {
    for (const { text } of course.radio) expect(text.split(' ').length, text).toBeLessThanOrEqual(14);
  });

  it('leaves enough time to read every message', () => {
    course.radio.forEach(({ at, text }, i) => {
      const next = course.radio[i + 1]?.at ?? course.length;
      // The radio box stays for four seconds and a bit for every letter.
      const seconds = (next - at) / course.speed;
      expect(seconds, text).toBeGreaterThan(Math.min(4.5, 1.5 + text.length * 0.045));
    });
    for (const { parts } of plan.legs) expect(parts[0].radio).toBeUndefined();
  });
});

describe.each(FLIGHTS)('a robot pilot: $name', ({ plan }) => {
  it('gets to the planet with a whole ship and every shard', () => {
    const pilot = new Pilot(plan, { reaction: 0.25 }).fly();
    expect(pilot.downs).toBe(0);
    expect(pilot.hits.length).toBeLessThanOrEqual(1);
    // On the second flight it knows the way, and only needs what is left.
    const again = new Pilot(plan, { reaction: 0.16, shardsTaken: [...pilot.run.shardsTaken] }).fly();
    expect(again.run.shardsTaken.size).toBe(SHARDS_PER_FLIGHT);
    expect(pilot.seconds).toBeGreaterThan(40);
    expect(pilot.seconds).toBeLessThan(75);
  });

  it('gets there sooner if it flies farther to the right, and that is not much harder', () => {
    const calm = new Pilot(plan, { reaction: 0.2 }).fly();
    const quick = new Pilot(plan, { reaction: 0.2, place: 520 }).fly();
    expect(quick.seconds).toBeLessThan(calm.seconds * 0.9);
    expect(quick.downs).toBeLessThanOrEqual(1);
  });

  it('is sometimes a daydreamer, and gets there with a few bumps', () => {
    for (const seed of [1, 2, 3]) {
      const dreams = { share: 0.7, random: fixed(seed) };
      const pilot = new Pilot(plan, { reaction: 0.3, sight: 1.3, dreams }).fly();
      expect(pilot.downs, `seed ${seed}`).toBeLessThan(6);
    }
  });
});

/** A flight with only the parts that a test is about. */
function fly(parts: readonly FlightPart[], built: readonly string[] = []) {
  const course = courseOf({ title: 'Test', pace: 1, legs: [{ radio: 'One.', parts }, { radio: 'Two.', parts: [] }], arrival: 'There.', notes: [] });
  const run = new FlightRun(course, { gear: gearOf(new Set(built)) });
  const events: string[] = [];
  const play = (seconds: number, keys: Partial<FlightKeys> = {}): void => {
    for (let t = 0; t < seconds - 1e-9; t += TICK) {
      run.tick({ ...NO_KEYS, ...keys }, TICK);
      for (const event of run.takeEvents()) {
        const more = 'by' in event ? ` ${event.by}` : 'what' in event ? ` ${event.what}` : 'stage' in event ? ` ${event.stage}` : '';
        if (event.kind !== 'radio') events.push(event.kind + more);
      }
    }
  };
  /** Jumps to a place on the way, as if the ship had flown there. */
  const goTo = (x: number, y = course.wayAt(x)): void => {
    run.distance = x - FLIGHT.startX;
    Object.assign(run.ship, { x: FLIGHT.startX, y, vx: 0, vy: 0 });
    for (const part of [run.rocks, run.comets, run.jellies, run.flares]) part.reset(run.distance);
  };
  return { course, run, events, play, goTo };
}

describe('the pace', () => {
  const { room, startX, pace, flareSpeed } = FLIGHT;

  it('goes up all the way to the right, and is the usual one where the flight begins', () => {
    expect(paceAt(startX)).toBe(1);
    expect(paceAt(room.left)).toBe(pace.slowest);
    expect(paceAt(room.right)).toBe(pace.fastest);
    for (let x = room.left; x < room.right; x += 10) expect(paceAt(x + 10)).toBeGreaterThan(paceAt(x));
  });

  it('is really felt after a moment', () => {
    const { run, play, course } = fly([{ kind: 'rocks', length: 9000, density: 0, sizes: ['small'] }]);
    play(3.5, { across: 1 });
    expect(run.speed).toBeGreaterThan(course.speed * 1.75);
    play(3.5, { across: -1 });
    expect(run.speed).toBeLessThan(course.speed * 0.9);
  });

  it('moves the view ahead, so that fast ships see enough', () => {
    expect(leadAt(pace.slowest)).toBe(0);
    expect(leadAt(1)).toBe(0);
    const secondsToSee = (at: number): number => (1280 + leadAt(at) - (at === 1 ? startX : room.right)) / (FLIGHT.cruiseSpeed * at);
    expect(secondsToSee(pace.fastest)).toBeGreaterThan(1);
    // The ship itself never gets close to the right edge.
    expect(room.right - leadAt(pace.fastest)).toBeLessThan(700);
  });

  it('needs the same way to brake, however fast it was', () => {
    const wayFrom = (speed: number): number => (speed - flareSpeed) / brakeFor(speed, FLIGHT.cruiseSpeed);
    const usual = wayFrom(FLIGHT.cruiseSpeed);
    for (const at of [1, 1.3, 1.6, pace.fastest]) expect(wayFrom(FLIGHT.cruiseSpeed * at)).toBeCloseTo(usual);
  });
});

describe('the ship', () => {
  it('follows the keys, glides to a stop, and stays inside of the picture', () => {
    const { run, play } = fly([{ kind: 'rocks', length: 9000, density: 0, sizes: ['small'] }]);
    run.vitals.protect(99);
    play(0.5, { upDown: -1 });
    expect(run.ship.y).toBeLessThan(260);
    expect(run.ship.vy).toBeCloseTo(-FLIGHT.steerSpeed, -2);
    play(0.6);
    expect(Math.abs(run.ship.vy)).toBeLessThan(10);
    play(3, { upDown: -1, across: 1 });
    expect(run.ship).toMatchObject({ x: FLIGHT.room.right, y: FLIGHT.room.top, vx: 0, vy: 0 });
    play(4, { upDown: 1, across: -1 });
    expect(run.ship).toMatchObject({ x: FLIGHT.room.left, y: FLIGHT.room.bottom, vx: 0, vy: 0 });
  });

  it('loses one plate at a rock, and is safe for a moment', () => {
    const { run, events, play, goTo, course } = fly([{ kind: 'wall' }]);
    goTo(course.rocks[0].x - 200, 360);
    play(1);
    expect(events).toEqual(['hurt rock']);
    expect(run.vitals.hearts).toBe(HULL.plates - 1);
    // The wall is thick, but one bump is enough.
    play(HEARTS.safeSeconds);
    expect(run.vitals.hearts).toBe(HULL.plates - 1);
    expect(run.distance + run.ship.x).toBeGreaterThan(course.rocks[0].x + 200);
  });

  it('goes on from the last singing stone with a whole hull', () => {
    const { run, events, play, goTo, course } = fly([{ kind: 'wall' }]);
    const [beacon] = course.beacons;
    goTo(beacon.x - 50);
    play(0.5);
    expect(events).toEqual(['beacon']);
    const wall = course.rocks[0].x;
    run.vitals.hearts = 1;
    goTo(wall - 200, 360);
    play(1);
    expect(events).toEqual(['beacon', 'down rock']);
    const { distance } = run;
    play(1);
    expect(run.distance).toBe(distance);
    run.restart();
    expect(run.vitals.hearts).toBe(HULL.plates);
    expect(run.distance + run.ship.x).toBeCloseTo(beacon.x);
    // It passes the same stone again, and gets nothing twice.
    play(0.5);
    expect(events).toEqual(['beacon', 'down rock']);
  });

  it('starts from the beginning if there was no stone yet', () => {
    const { run, goTo, play } = fly([{ kind: 'crumbs' }]);
    goTo(1200);
    play(0.1, { pulse: true });
    run.restart();
    expect(run.distance).toBe(0);
    expect(run.vitals.energy).toBe(run.vitals.mostEnergy);
    expect(run.rocks.all.every(({ isBroken, push }) => !isBroken && push.vx === 0)).toBe(true);
  });

  it('gets one plate and all energy back at a singing stone', () => {
    const { run, goTo, play, course } = fly([]);
    run.vitals.hearts = 2;
    run.vitals.energy = 5;
    goTo(course.beacons[0].x - 20);
    play(0.2);
    expect(run.vitals.hearts).toBe(3);
    expect(run.vitals.energy).toBe(run.vitals.mostEnergy);
  });

  it('takes two more hits with the thicker hull', () => {
    expect(fly([], ['ship-armor']).run.vitals.hearts).toBe(HULL.plates + 2);
  });

  it('arrives, and then nothing can happen any more', () => {
    const { run, events, goTo, play, course } = fly([]);
    goTo(course.length + FLIGHT.startX - 30);
    play(0.3, { upDown: 1 });
    expect(events).toEqual(['beacon', 'arrived']);
    expect(run.progress).toBe(1);
    const { y } = run.ship;
    play(0.3, { upDown: 1 });
    expect(run.ship.y).toBe(y);
  });
});

describe('Reality View on the way', () => {
  it('flies through everything imagined, and costs energy', () => {
    const { run, events, play, goTo, course } = fly([{ kind: 'wall' }]);
    goTo(course.rocks[0].x - 200, 360);
    play(1.2, { isHonest: true });
    run.leaveReality();
    play(0.3);
    expect(events).toEqual([]);
    expect(run.vitals.energy).toBeLessThan(ENERGY.full - FLIGHT.realityPerSecond);
  });

  it('stops when the battery is empty', () => {
    const { events, play } = fly([{ kind: 'rocks', length: 2000, density: 0, sizes: ['small'] }]);
    play(ENERGY.full / FLIGHT.realityPerSecond + 0.05, { isHonest: true });
    expect(events[0]).toBe('energy-empty');
  });

  it('does not help against a flare, not even behind a giant rock', () => {
    const { run, events, play, goTo, course } = fly([{ kind: 'flare' }]);
    const { at } = course.flares[0];
    const flare = (keys: Partial<FlightKeys>): void => {
      run.restart();
      events.length = 0;
      goTo(at + FLIGHT.startX - 2);
      play(FLIGHT_FLARE.warningSeconds);
      run.ship.y = course.wayAt(run.distance + run.ship.x);
      play(FLIGHT_FLARE.hereSeconds, keys);
    };
    flare({});
    expect(events).toEqual(['flare warning', 'flare here']);
    flare({ isHonest: true });
    expect(events).toEqual(['flare warning', 'flare here', 'hurt flare']);
  });

  it('gives the shade back as soon as it is off', () => {
    const { run, events, play, goTo, course } = fly([{ kind: 'flare' }]);
    goTo(course.flares[0].at + FLIGHT.startX - 2);
    play(FLIGHT_FLARE.warningSeconds - 0.5);
    play(0.45, { isHonest: true });
    run.leaveReality();
    run.ship.y = course.wayAt(run.distance + run.ship.x);
    play(FLIGHT_FLARE.hereSeconds);
    expect(events).toEqual(['flare warning', 'flare here']);
  });
});

describe('a flare on the way', () => {
  it('slows the ship down, and hurts everybody without shade', () => {
    const { run, events, play, goTo, course } = fly([{ kind: 'flare' }]);
    goTo(course.flares[0].at + FLIGHT.startX - 2, 360);
    play(FLIGHT_FLARE.warningSeconds - 0.1);
    expect(run.speed).toBeCloseTo(FLIGHT.flareSpeed, 0);
    // The giants are in the right part of the picture now, where everybody sees them.
    const giants = run.rocks.near.filter(({ plan }) => plan.size === 'giant');
    expect(giants).toHaveLength(2);
    for (const { x } of giants) expect(x - run.distance).toBeLessThan(1_080);
    run.ship.y = 360;
    play(FLIGHT_FLARE.hereSeconds + 0.3);
    expect(events).toEqual(['flare warning', 'flare here', 'hurt flare', 'flare quiet']);
    play(2, { isHonest: true });
    expect(run.speed / (course.speed * paceAt(run.ship.x))).toBeCloseTo(1, 1);
  });
});

describe('a stream on the way', () => {
  const STREAMS = [{ kind: 'streams', count: 2, push: 180 }] as const;

  it('carries a ship that does not steer, first one way and then the other', () => {
    const { run, events, play, goTo, course } = fly(STREAMS);
    const [first, second] = course.streams;
    expect(Math.sign(first.push)).toBe(-Math.sign(second.push));
    for (const { from, push } of [first, second]) {
      goTo(from - 20, 360);
      run.vitals.protect(9);
      play(0.9);
      expect((run.ship.y - 360) * Math.sign(push)).toBeGreaterThan(90);
      play(0.8);
    }
    expect(events).toEqual(['stream', 'stream']);
  });

  it('is weaker than the engine, so everybody can hold their height', () => {
    for (const { plan } of FLIGHTS) {
      for (const { push } of plan.legs.flatMap(({ parts }) => parts.filter((it) => it.kind === 'streams'))) {
        expect(push).toBeLessThan(FLIGHT.steerSpeed * 0.65);
      }
    }
  });

  it('is imagined, so Reality View switches it off', () => {
    const { run, events, play, goTo, course } = fly(STREAMS);
    goTo(course.streams[0].from - 20, 360);
    play(0.9, { isHonest: true });
    expect(run.ship.y).toBe(360);
    expect(events).toEqual([]);
  });
});

describe('the pulse on the way', () => {
  it('turns crumbs into dust, and opens the curtain', () => {
    const { run, events, play, goTo, course } = fly([{ kind: 'crumbs' }]);
    // There is time for it: about half a second before the ship would touch the first one.
    for (const early of [180, 120, 60]) {
      run.restart();
      events.length = 0;
      goTo(course.rocks[0].x - early, 360);
      play(TICK, { pulse: true });
      expect(run.rocks.all.filter(({ isBroken }) => isBroken).length).toBeGreaterThan(8);
      run.vitals.refill();
      play(1);
      expect(events, `${early} pixels early`).toEqual(['pulse']);
    }
  });

  it('pushes middle-sized rocks away and leaves the big ones alone', () => {
    const { run, play, goTo, course } = fly([{ kind: 'rocks', length: 2000, density: 9, sizes: ['medium', 'large'] }]);
    for (const size of ['medium', 'large'] as const) {
      const rock = course.rocks.find((it) => it.size === size)!;
      goTo(rock.x - rock.radius - 60, rock.y);
      run.vitals.refill();
      run.sincePulse = Infinity;
      const before = run.rocks.near.find(({ plan }) => plan === rock)!;
      play(TICK, { pulse: true });
      play(0.3, { isHonest: true });
      expect(Math.hypot(before.push.x, before.push.y) > 40, size).toBe(size === 'medium');
    }
  });

  it('has no power in Reality View, like everything imagined', () => {
    const { run, events, play, goTo, course } = fly([{ kind: 'crumbs' }]);
    goTo(course.rocks[0].x - 60, 360);
    play(TICK, { pulse: true, isHonest: true });
    expect(events).toEqual([]);
    expect(run.rocks.all.some(({ isBroken }) => isBroken)).toBe(false);
  });

  it('needs energy and a short pause', () => {
    const { run, events, play } = fly([]);
    play(TICK, { pulse: true });
    play(TICK, { pulse: true });
    expect(events).toEqual(['pulse']);
    play(PULSE.pauseSeconds);
    run.vitals.energy = ENERGY.pulse - 1;
    play(TICK, { pulse: true });
    expect(events).toEqual(['pulse', 'too-tired']);
  });

  it('reaches farther with the stronger pulse', () => {
    const broken = [[], ['strong-pulse']].map((built) => {
      const { run, play, goTo, course } = fly([{ kind: 'crumbs' }], built);
      goTo(course.rocks[0].x - 130, 360);
      play(TICK, { pulse: true });
      return run.rocks.all.filter(({ isBroken }) => isBroken).length;
    });
    expect(broken[1]).toBeGreaterThan(broken[0]);
  });
});

describe('a close call', () => {
  /** One rock, and a ship that flies past it with this much room between the two. */
  const pass = (room: number, keys: Partial<FlightKeys> = {}) => {
    const flight = fly([{ kind: 'rocks', length: 600, density: 0, sizes: ['large'] }]);
    const { run, goTo, play, course } = flight;
    const [rock] = course.rocks;
    const y = rock.y + (rock.y > 360 ? -1 : 1) * (rock.radius * ROCKS.hitShare + HULL.radius + room);
    goTo(rock.x - 250, y);
    run.vitals.energy = 50;
    play(0.9, keys);
    return flight;
  };

  it('is worth a little energy, once for every rock', () => {
    expect(pass(NEAR_MISS.gap - 5).events).toEqual(['near-miss']);
    const [close, far] = [pass(NEAR_MISS.gap - 5), pass(NEAR_MISS.gap + 5)];
    expect(far.events).toEqual([]);
    expect(close.run.vitals.energy - far.run.vitals.energy).toBeCloseTo(NEAR_MISS.energy);
  });

  it('is nothing special after a hit, or in Reality View', () => {
    expect(pass(-6).events).toEqual(['hurt rock']);
    expect(pass(NEAR_MISS.gap - 5, { isHonest: true }).events).toEqual([]);
  });

  it('never pays for a pulse, not even in a tunnel', () => {
    expect(NEAR_MISS.energy / NEAR_MISS.pauseSeconds).toBeLessThan(ENERGY.perSecond / 2);
    expect(NEAR_MISS.energy).toBeLessThan(ENERGY.pulse / 3);
  });
});

describe('gates', () => {
  it('are counted one after the other, and again after a crash', () => {
    const { run, events, play, goTo, course } = fly([{ kind: 'gates', count: 2, gap: 290 }]);
    expect(course.gates).toHaveLength(2);
    const passBoth = (): void => {
      for (const x of course.gates) {
        goTo(x - 20);
        play(0.1);
      }
    };
    const heard = (): string[] => events.filter((kind) => kind === 'gate');
    passBoth();
    expect(heard()).toHaveLength(2);
    play(0.5);
    expect(heard()).toHaveLength(2);
    run.restart();
    // Nobody can be hurt in the first moments, and that also keeps the gates quiet.
    play(HEARTS.restartSeconds);
    passBoth();
    expect(heard()).toHaveLength(4);
  });

  it('are only air in Reality View', () => {
    const { events, play, goTo, course } = fly([{ kind: 'gates', count: 1, gap: 290 }]);
    goTo(course.gates[0] - 20);
    play(0.1, { isHonest: true });
    expect(events).toEqual([]);
  });
});

describe('comets', () => {
  it('show their line first, follow the ship for a moment, and then fly straight', () => {
    const { run, events, play, goTo, course } = fly([{ kind: 'comets', count: 1, apart: 560 }]);
    goTo(course.comets[0].at + FLIGHT.startX - 2, 360);
    play(COMET.aimSeconds - 0.1, { upDown: -1, isHonest: true });
    const [comet] = run.comets.flying;
    expect(comet.y).toBeCloseTo(run.ship.y, 0);
    play(0.3, { upDown: 1, isHonest: true });
    const { y } = comet;
    expect(Math.abs(run.ship.y - y)).toBeGreaterThan(20);
    play(1, { upDown: 1, isHonest: true });
    expect(comet.y).toBe(y);
    expect(events).toEqual(['comet warns', 'comet starts']);
    expect(comet.x).toBeLessThan(900);
  });

  it('hit a ship that does not move', () => {
    const { run, events, play, goTo, course } = fly([{ kind: 'comets', count: 1, apart: 560 }]);
    goTo(course.comets[0].at + FLIGHT.startX - 2, 360);
    for (const rock of run.rocks.all) rock.isBroken = true;
    play(COMET.warningSeconds + 1.3);
    expect(events).toEqual(['comet warns', 'comet starts', 'hurt comet']);
  });
});

describe('jellies', () => {
  const start = () => {
    const flight = fly([{ kind: 'jellies', count: 1 }]);
    const { x } = flight.course.jellies[0];
    flight.goTo(x - (1330 - FLIGHT.startX) / (1 - JELLY.swimsAlong) - 4, 360);
    for (const rock of flight.run.rocks.all) rock.isBroken = true;
    flight.play(0.1);
    return { ...flight, jelly: flight.run.jellies.swimming[0] };
  };

  it('come closer to the warm engine', () => {
    const { run, play, jelly, events } = start();
    const before = Math.abs(jelly.y - run.ship.y);
    play(2);
    expect(Math.abs(jelly.y - run.ship.y)).toBeLessThan(before);
    play(4);
    expect(events).toEqual(['hurt jelly']);
  });

  it('are happy after a pulse and float away', () => {
    const { run, play, jelly, events } = start();
    while (jelly.x > run.ship.x + 120) play(TICK);
    play(TICK, { pulse: true });
    expect(jelly.isHappy).toBe(true);
    play(2);
    expect(events).toEqual(['pulse']);
  });
});

describe('shards on the way', () => {
  it('are picked up once, and stay picked up after a crash', () => {
    const { run, events, play, goTo, course } = fly([{ kind: 'rocks', length: 600, density: 0, sizes: ['small'], shard: true }]);
    const [shard] = course.shards;
    goTo(shard.x - 60, shard.y);
    play(0.5, { isHonest: true });
    expect(events).toEqual(['shard']);
    run.restart();
    goTo(shard.x - 60, shard.y);
    play(0.5, { isHonest: true });
    expect(events).toEqual(['shard']);
  });
});

describe('rocks that move', () => {
  it('are exactly where the course was planned when they meet the ship', () => {
    for (const { course } of FLIGHTS) {
      for (const rock of course.rocks) {
        expect(rockAt(rock, rock.x - FLIGHT.startX)).toEqual({ x: rock.x, y: rock.y });
      }
    }
  });
});

describe('the notes about the flights', () => {
  it('say what is real, with a source for every claim', () => {
    for (const { plan } of FLIGHTS) {
      expect(plan.notes.length).toBeGreaterThan(0);
      for (const { tag, sources, name } of plan.notes) {
        if (tag !== 'imagined') expect(sources.length, name).toBeGreaterThan(0);
        for (const key of sources) expect(SOURCES, name).toHaveProperty(key);
      }
    }
  });
});
