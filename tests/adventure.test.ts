import { describe, expect, it } from 'vitest';
import {
  WISHLING, ENERGY, FLARE, HEARTS, MISSION, MOTH, PULSE, SHARDS, SKYFALL,
} from '../src/config/adventureTuning';
import type { Adventure } from '../src/data/adventure';
import { adventureOf } from '../src/data/adventures';
import { planetById, PLANETS, SOURCES } from '../src/data/planets';
import { isInReach } from '../src/logic/adventure/adventureRun';
import { findAdventureProblems, spotsOf } from '../src/logic/adventure/check';
import { Wishling } from '../src/logic/adventure/wishling';
import type { Creature } from '../src/logic/adventure/creature';
import { gearOf } from '../src/logic/adventure/gear';
import { heightOf } from '../src/logic/adventure/missionRun';
import { isHunting } from '../src/logic/adventure/creature';
import { Moth } from '../src/logic/adventure/moth';
import { Rhythm } from '../src/logic/adventure/rhythm';
import { Skyfall } from '../src/logic/adventure/skyfall';
import { Vitals } from '../src/logic/adventure/vitals';
import { explore, Land, spotsWithWayBack } from './explorer';
import { bodyFor, terrainFor, TICK } from './helpers';
import { countHits, Hero } from './hero';
import { fixed, startAdventure } from './playground';

const planet = planetById('trappist-1e');
const adventure = adventureOf(planet.id)!;
const ADVENTURE_PLANETS = PLANETS.filter(({ id }) => adventureOf(id));

describe('hearts and energy', () => {
  it('loses one heart per hit, with a break in between', () => {
    const vitals = new Vitals();
    expect(vitals.hurt()).toBe(true);
    expect(vitals.hurt()).toBe(false);
    vitals.step(HEARTS.safeSeconds, false);
    expect(vitals.hurt()).toBe(true);
    expect(vitals.hearts).toBe(HEARTS.atStart - 2);
  });

  it('looks hurt only after a real hit, and not after a window was closed', () => {
    const vitals = new Vitals();
    vitals.protect(1);
    expect([vitals.isSafe, vitals.isShaken]).toEqual([true, false]);
    vitals.step(1.1, false);
    vitals.hurt();
    expect([vitals.isSafe, vitals.isShaken]).toEqual([true, true]);
    vitals.step(HEARTS.safeSeconds + 0.1, false);
    expect([vitals.isSafe, vitals.isShaken]).toEqual([false, false]);
  });

  it('is down without hearts, and full again after a refill', () => {
    const vitals = new Vitals(1);
    vitals.hurt();
    expect(vitals.isDown).toBe(true);
    vitals.step(10, false);
    expect(vitals.hurt()).toBe(false);
    vitals.refill();
    expect(vitals.hearts).toBe(1);
    expect(vitals.isDown).toBe(false);
  });

  it('only heals hearts at a place to rest', () => {
    const vitals = new Vitals();
    vitals.hurt();
    for (let t = 0; t < 5; t += TICK) vitals.step(TICK, false);
    expect(vitals.hearts).toBe(HEARTS.atStart - 1);
    for (let t = 0; t < HEARTS.healSeconds + TICK; t += TICK) vitals.step(TICK, true);
    expect(vitals.hearts).toBe(HEARTS.atStart);
  });

  it('refuses a pulse without energy and fills up again after a break', () => {
    const vitals = new Vitals();
    while (vitals.pay(ENERGY.pulse));
    const left = vitals.energy;
    expect(left).toBeLessThan(ENERGY.pulse);
    vitals.step(ENERGY.breakSeconds / 2, false);
    expect(vitals.energy).toBe(left);
    for (let t = 0; t < 12; t += TICK) vitals.step(TICK, false);
    expect(vitals.energy).toBe(ENERGY.full);
  });
});

describe('flares', () => {
  it('warn long enough before they burn', () => {
    const flares = new Rhythm({ first: 10, every: 30 }, FLARE);
    const changes: { stage: string; at: number }[] = [];
    for (let at = 0; at < 60; at += TICK) {
      const stage = flares.step(TICK);
      if (stage) changes.push({ stage, at });
    }
    const { warningSeconds, hereSeconds } = FLARE;
    const burns = 10 + warningSeconds;
    const ends = burns + hereSeconds;
    expect(changes.slice(0, 4).map(({ stage }) => stage)).toEqual(['warning', 'here', 'quiet', 'warning']);
    [10, burns, ends, ends + 30].forEach((at, index) => expect(changes[index]?.at).toBeCloseTo(at, 0.5));
  });
});

/** Steps a creature next to somebody who stands still, and writes down what it does. */
function watch(creature: Creature, x: number, seconds: number, isFair = true) {
  const terrain = terrainFor(planet);
  const prey = { x, y: terrain.groundY(x), isOnGround: true, isFair };
  const log: { what: string; at: number }[] = [];
  for (let t = 0; t < seconds; t += TICK) {
    const what = creature.step(TICK, prey, terrain);
    if (what) log.push({ what, at: t });
  }
  return log;
}

describe('creatures', () => {
  const wishling = (): Wishling => new Wishling({ from: 3300, to: 3700 });
  const moth = (): Moth => new Moth({ x: 3500, y: 560 });

  it.each([
    ['wishling', wishling, WISHLING.swellSeconds],
    ['moth', moth, MOTH.aimSeconds],
  ] as const)('a %s always warns before it strikes', (_name, make, seconds) => {
    const log = watch(make(), 3550, 90);
    const strikes = log.filter(({ what }) => what === 'strikes');
    expect(strikes.length).toBeGreaterThan(2);
    for (const { at } of strikes) {
      const warning = log.filter((it) => it.what === 'warns' && it.at < at).at(-1);
      expect(at - (warning?.at ?? at)).toBeGreaterThan(seconds - 0.05);
    }
  });

  it.each([['wishling', wishling], ['moth', moth]] as const)(
    'a %s leaves somebody alone who cannot be found',
    (_name, make) => {
      expect(watch(make(), 3600, 20, false)).toEqual([]);
    },
  );

  it('a wishling never leaves its stretch', () => {
    const creature = wishling();
    const terrain = terrainFor(planet);
    for (let t = 0; t < 40; t += TICK) {
      const x = 3500 + Math.sin(t) * 400;
      creature.step(TICK, { x, y: terrain.groundY(x), isOnGround: true, isFair: true }, terrain);
      expect(creature.x).toBeGreaterThanOrEqual(3300);
      expect(creature.x).toBeLessThanOrEqual(3700);
    }
  });

  it('a wishling is never a surprise: it needs seconds, and everybody is faster', () => {
    const terrain = terrainFor(planet);
    const creature = wishling();
    const ground = terrain.groundY(3550);
    let noticedAt: number | undefined;
    for (let t = 0; t < 30; t += TICK) {
      const what = creature.step(TICK, { x: 3550, y: ground, isOnGround: true, isFair: true }, terrain);
      if (what === 'notices') noticedAt ??= t;
      // It is always in the picture, never below the ground.
      expect(creature.y).toBeLessThan(terrain.groundY(creature.x) - creature.size * 0.9 + (creature.isDangerous ? 99 : 0));
      if (!creature.isDangerous) continue;
      expect(t - noticedAt!).toBeGreaterThan(3);
      break;
    }
    expect(creature.isDangerous).toBe(true);
    const escape = bodyFor(planet).walkSpeed * WISHLING.swellSeconds;
    expect(escape).toBeGreaterThan(WISHLING.burstReach * 2.5);
    expect(WISHLING.speed).toBeLessThan(bodyFor(planet).walkSpeed / 3);
  });

  it('a wishling that has felt a pulse is a friend, and stays one', () => {
    const terrain = terrainFor(planet);
    const creature = wishling();
    watch(creature, 3500, 0.5);
    expect(creature.stun(terrain, PULSE.stunSeconds)).toBe(true);
    expect(creature.hasSeedsInTheAir).toBe(true);
    expect(creature.stun(terrain, PULSE.stunSeconds)).toBe(false);
    const log = watch(creature, 3510, 60);
    expect(log).toEqual([]);
    expect(creature.mood).toBe('friend');
    // Its seeds have grown back, so somebody can fly with them again.
    expect(creature.fluff).toBe(1);
    expect(creature.stun(terrain, PULSE.stunSeconds)).toBe(true);
    creature.reset();
    expect(watch(creature, 3510, 30)).toEqual([]);
  });

  it.each([['moth', moth]] as const)(
    'a stunned %s is harmless for the promised time and then goes home',
    (_name, make) => {
      const creature = make();
      const terrain = terrainFor(planet);
      watch(creature, 3600, 1);
      expect(creature.stun(terrain, PULSE.stunSeconds)).toBe(true);
      expect(creature.stun(terrain, PULSE.stunSeconds)).toBe(false);
      const log = watch(creature, 3600, PULSE.stunSeconds - 0.1);
      expect(creature.isDangerous).toBe(false);
      expect(creature.mood).toBe('stunned');
      expect(log.map(({ what }) => what)).toEqual(['lands']);
      watch(creature, 3600, 0.2);
      expect(creature.mood).not.toBe('stunned');
    },
  );
});

describe('one thing after the other', () => {
  /** Two wishlings and a moth, all of them hungry for company, and a flare that wants to come, too. */
  const crowd = () =>
    startAdventure(planet.id, {
      changes: {
        creatures: [
          { kind: 'wishling', roams: { from: 3330, to: 3480 } },
          { kind: 'wishling', roams: { from: 3400, to: 3560 } },
          { kind: 'moth', x: 3440, y: 560 },
        ],
        flares: { first: 4, every: 6, from: 'left', slope: 0.45 },
      },
    });

  it('never lets two creatures hunt at the same time', () => {
    const { put, play, run } = crowd();
    put(3440);
    let hunts = 0;
    play(90, {}, () => {
      run.vitals.hearts = 5;
      const busy = run.creatures.filter(isHunting);
      hunts = Math.max(hunts, busy.length);
    });
    expect(hunts).toBe(1);
  });

  it('keeps all creatures at home while a flare burns, and the flare waits for a hunt to end', () => {
    const { put, play, run, events } = crowd();
    put(3440);
    play(90, {}, () => {
      run.vitals.hearts = 5;
      const flare = events.at(-1);
      // Whoever was hunting already may finish, but nobody begins.
      if (flare?.kind === 'flare' && flare.stage === 'warning') expect(run.hunter).toBeUndefined();
    });
    const begins = events.flatMap((it, i) => (it.kind === 'creature' && it.what === 'warns' ? [i] : []));
    expect(begins.length).toBeGreaterThan(0);
  });
});

describe('time to read', () => {
  it('stands still while your hands are busy, whatever is right next to you', () => {
    const { put, play, run, kinds } = startAdventure(planet.id);
    put(3450);
    run.isTimeStill = true;
    play(40);
    expect(kinds()).toEqual([]);
    expect(run.vitals.hearts).toBe(HEARTS.atStart);
    run.isTimeStill = false;
    play(25);
    expect(kinds()).toContain('hurt wishling');
  });

  it('does not stand still in an escape, because then nobody would ever have to run', () => {
    const { run, put, play, kinds } = startAdventure(planet.id, { stepsDone: 4 });
    put(6220);
    run.isTimeStill = true;
    play(40);
    expect(kinds().some((it) => it.startsWith('down'))).toBe(true);
  });

  it('is peaceful while there are words on the screen', () => {
    const { put, play, run, kinds } = startAdventure(planet.id);
    put(3450);
    play(60, {}, () => void (run.isReading = true));
    expect(kinds().filter((it) => /hurt|flare|strikes/.test(it))).toEqual([]);
  });

  it('gives you a moment after a window was closed', () => {
    const { put, run, play, walker, kinds } = startAdventure(planet.id);
    put(3450);
    const [wishling] = run.creatures as [Wishling];
    run.resume();
    Object.assign(wishling, { x: walker.x, mood: 'bursting', since: 0 });
    play(0.1);
    expect(kinds()).not.toContain('hurt wishling');
    play(HEARTS.resumeSeconds);
    Object.assign(wishling, { x: walker.x, mood: 'bursting', since: 0 });
    play(0.1);
    expect(kinds()).toContain('hurt wishling');
  });
});

describe('falling rocks', () => {
  it('show where they will hit, and never fall on a roof', () => {
    const roof = { from: 3400, to: 3600 };
    const skyfall = new Skyfall(terrainFor(planet), [roof], fixed(3));
    let landed = 0;
    for (let t = 0; t < 120; t += TICK) {
      const before = new Map(skyfall.rocks.map((rock) => [rock, rock.left]));
      for (const rock of skyfall.step(TICK, { where: [{ from: 3000, to: 4000 }] }, { x: 3500, vx: 0 })) {
        landed++;
        expect(before.has(rock)).toBe(true);
        expect(rock.x < roof.from || rock.x > roof.to).toBe(true);
      }
      for (const rock of skyfall.rocks) {
        if (!before.has(rock)) expect(rock.left).toBe(SKYFALL.warningSeconds);
      }
    }
    expect(landed).toBeGreaterThan(5);
  });
});

describe('the whole adventure', () => {
  const start = (changes?: Partial<Adventure>) => startAdventure(planet.id, { changes });

  it('is peaceful next to the ship, for as long as you like', () => {
    const { play, run } = start();
    play(180);
    expect(run.vitals.hearts).toBe(HEARTS.atStart);
  });

  it('gets dangerous for somebody who stands still in the open', () => {
    const { put, play, kinds } = start();
    put(3450);
    play(25);
    expect(kinds()).toContain('hurt wishling');
    const under = start();
    under.put(4300);
    under.play(12);
    expect(under.kinds()).toContain('hurt moth');
  });

  it('cannot be hurt by imagined things in Reality View, but by a flare', () => {
    const { run, put, play, kinds } = start();
    put(3450);
    for (let i = 0; i < 60; i++) {
      run.vitals.energy = 100;
      play(1, { isHonest: true });
    }
    expect(kinds().filter((it) => it.startsWith('hurt'))).toEqual(
      expect.arrayContaining(['hurt flare']),
    );
    expect(kinds()).not.toContain('hurt wishling');
  });

  it('is safe from a flare in the shadow', () => {
    const { put, play, kinds, run } = start();
    put(4775);
    play(60);
    expect(kinds()).toContain('flare');
    expect(kinds()).not.toContain('hurt flare');
    expect(run.shadows?.covers(3500, 808)).toBe(false);
    // On top of a roof there is no shadow, only below it.
    const roof = adventure.roofs[0]!;
    const middle = (roof.from + roof.to) / 2;
    expect(run.shadows?.covers(middle, 806)).toBe(true);
    expect(run.shadows?.covers(middle, 600)).toBe(false);
  });

  it('takes imagined platforms away in Reality View, and gives them back', () => {
    const { walker, put, play, terrain } = start();
    // This one is not next to a golden path, so nothing else catches you.
    const stone = adventure.phantoms.findIndex(({ x }) => x === 1960);
    put(2005, 680);
    walker.standingOn = planet.layout.ledges.length + stone;
    play(0.5);
    expect(walker.y).toBe(680);
    play(1.5, { isHonest: true });
    expect(walker.y).toBeCloseTo(terrain.groundY(walker.x), 0);
    play(0.1);
    expect(terrain.goneLedges.size + terrain.goneWalls.size).toBe(0);
  });

  it('lets you through an imagined wall only in Reality View, and never keeps you inside', () => {
    const wall = adventure.phantomWalls[0]!;
    const { walker, put, play } = start();
    put(wall.x + 120);
    play(2, { direction: -1 });
    expect(walker.x).toBeGreaterThan(wall.x + wall.width);
    play(0.25, { direction: -1, isHonest: true });
    expect(walker.x).toBeLessThan(wall.x + wall.width);
    play(1);
    const isOutside = walker.x < wall.x || walker.x > wall.x + wall.width;
    expect(isOutside).toBe(true);
  });

  it('uses energy for Reality View and says when it is empty, unless looking is free', () => {
    const free = start();
    free.put(2000);
    free.play(30, { isHonest: true });
    expect(free.kinds()).not.toContain('energy-empty');
    expect(free.run.vitals.energy).toBe(ENERGY.full);
    const { put, play, kinds, run } = start({ isLookFree: undefined });
    put(2000);
    play(ENERGY.full / ENERGY.realityPerSecond - 1, { isHonest: true });
    expect(kinds()).not.toContain('energy-empty');
    play(1.2, { isHonest: true });
    expect(kinds()).toContain('energy-empty');
    expect(run.vitals.energy).toBeLessThan(1);
  });

  it('stuns what is close with a pulse, and nothing in Reality View', () => {
    const { put, play, events, run } = start();
    put(3450);
    play(1.2);
    play(TICK, { pulse: true });
    expect(events.find(({ kind }) => kind === 'pulse')).toEqual({ kind: 'pulse', stunned: 1 });
    const { energy } = run.vitals;
    play(TICK, { pulse: true, isHonest: true });
    expect(events.filter(({ kind }) => kind === 'pulse')).toHaveLength(1);
    expect(run.vitals.energy).toBeLessThanOrEqual(energy);
  });

  it('never moves somebody who stands still in the wind, but carries jumps', () => {
    const { walker, put, play } = start({ creatures: [] });
    put(4100);
    play(4);
    expect(walker.x).toBe(4100);
    play(TICK, { jump: true, holdsJump: true });
    play(1.5, { holdsJump: true });
    expect(walker.x).toBeGreaterThan(4115);
  });

  it('wakes you up at the last stone, with everything you found', () => {
    const { run, put, play, kinds } = start();
    expect(run.restartX).toBe(planet.layout.shipX);
    put(5010);
    play(0.1);
    expect(run.restartX).toBe(5010);
    put(3400);
    play(0.1);
    const taken = run.taken.size;
    expect(taken).toBe(1);
    while (!run.vitals.isDown) {
      put(3450);
      play(1);
    }
    expect(kinds().some((it) => it.startsWith('down'))).toBe(true);
    run.restart();
    expect(run.vitals.hearts).toBe(HEARTS.atStart);
    expect(run.taken.size).toBe(taken);
    expect(run.creatures.every(({ isDangerous }) => !isDangerous)).toBe(true);
  });

  it('takes hearts, one after the other, while the suit is too cold', () => {
    const { run, put, play, kinds } = start();
    put(5800);
    run.comfort = 0;
    play(3);
    expect(kinds()).toContain('hurt weather');
  });
});

// Exploring takes a while, above all where jumps are long and slow.
describe.each(ADVENTURE_PLANETS)('the adventure on $name', { timeout: 30_000 }, (place) => {
  const data = adventureOf(place.id)!;
  // Nobody can travel there without this.
  const gear = gearOf(new Set(data.needs && [data.needs.upgrade]));

  it('has no mistakes in its data', () => {
    expect(findAdventureProblems(place, data, SOURCES)).toEqual([]);
  });

  it('can be explored completely, even by a clumsy player, and never traps anybody', () => {
    const land = new Land(place, data);
    const spots = [...data.shards.filter(({ isFlying }) => !isFlying), ...data.mission.steps.flatMap(spotsOf)];
    for (const clumsy of [false, true]) {
      // Some shards float in the air. It is enough to fly past them.
      const flying = new Set(data.shards.filter(({ isFlying }) => isFlying));
      const onTheWay = (x: number, y: number): void => {
        for (const shard of flying) if (isInReach(shard, land.terrain, x, y)) flying.delete(shard);
      };
      const map = explore(land, { clumsy, onTheWay });
      expect([...flying]).toEqual([]);
      const reached = [...map.spots.values()];
      const wayBack = spotsWithWayBack(map);
      expect(map.spots.size - wayBack.size).toBe(0);
      const reach = Math.min(SHARDS.reach, MISSION.itemReach);
      for (const spot of spots) {
        const y = heightOf(spot, land.terrain);
        const isReached = reached.some((it) => Math.abs(it.x - spot.x) < reach && Math.abs(it.y - y) < 12);
        expect(isReached, `x ${spot.x}, y ${y}, clumsy ${clumsy}`).toBe(true);
      }
    }
  });

  it('is peaceful behind every imagined wall', () => {
    // Somebody may run out of energy in there. It fills up again, so all they
    // need is a place where nothing hurts them while they wait.
    for (const { x, width } of data.phantomWalls) {
      const isBehind = (at: number): boolean => at < x || at > x + width;
      const shipSide = place.layout.shipX > x;
      const roaming = data.creatures.filter((it) => {
        const at = 'roams' in it ? it.roams.from : 'x' in it ? it.x : place.layout.pools[it.pool]!.from;
        return isBehind(at) && at > x !== shipSide && Math.abs(at - x) < 400;
      });
      expect(roaming).toEqual([]);
    }
  });

  it.each([1, 2, 3])('can be won by a careful player, nearly without a scratch (%i)', (seed) => {
    const hero = new Hero(place, data, fixed(seed), { gear });
    hero.finishMission();
    expect(hero.run.mission.isDone).toBe(true);
    expect(hero.downs).toBe(0);
    expect(countHits(hero.events)).toBeLessThanOrEqual(3);
    // And then home, no matter what is still going on.
    hero.play(hero.brain.goToShip());
    expect(Math.abs(hero.walker.x - place.layout.shipX)).toBeLessThan(80);
  }, 120_000);

  it.each([1, 2])('can be won by a careless player, but it hurts (%i)', (seed) => {
    const hero = new Hero(place, data, fixed(seed), { gear, isCareful: false });
    hero.finishMission();
    expect(hero.run.mission.isDone).toBe(true);
    // A guardian takes nearly all the hearts a new player has. Without one, it is a bit easier.
    expect(countHits(hero.events)).toBeGreaterThanOrEqual(data.guardian ? HEARTS.atStart - 1 : 2);
  });
});
