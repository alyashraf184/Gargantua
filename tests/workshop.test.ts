import { describe, expect, it } from 'vitest';
import { BODY, ENERGY, HEARTS, JET, PULSE } from '../src/config/adventureTuning';
import { adventureOf } from '../src/data/adventures';
import { planetById, PLANETS } from '../src/data/planets';
import { FIRST_SCARF, scarfOf, SCARVES } from '../src/data/scarves';
import { upgradeById, UPGRADES, type UpgradeId } from '../src/data/upgrades';
import { AdventureRun, buildTerrain } from '../src/logic/adventure/adventureRun';
import { Crawler } from '../src/logic/adventure/crawler';
import { FIRST_GEAR, gearOf, protectionFrom } from '../src/logic/adventure/gear';
import { shardsEarned, shardsLeft, stateOf } from '../src/logic/adventure/purse';
import { shardId, stepId } from '../src/logic/adventure/saved';
import { flightShardId, SHARDS_PER_FLIGHT } from '../src/logic/flight/saved';
import { stepComfort } from '../src/logic/comfort';
import { createWalker, type Walker } from '../src/logic/walker';
import { bodyFor, TICK } from './helpers';

const e = planetById('trappist-1e');
const adventure = adventureOf(e.id)!;
const nothing = { shards: new Set<string>(), steps: new Set<string>(), upgrades: new Set<string>() };
const allSteps = adventure.mission.steps.map((_, index) => stepId(e.id, index));

describe('the upgrades', () => {
  it('have clear names, prices and texts', () => {
    const ids = UPGRADES.map(({ id }) => id);
    expect(new Set(ids).size).toBe(ids.length);
    for (const { cost, text, after } of UPGRADES) {
      expect(cost).toBeGreaterThan(0);
      expect(text).toMatch(/[.!?]$/);
      expect(text).not.toMatch(/ {2}|—/);
      if (after) expect(ids.indexOf(after)).toBeLessThan(ids.length);
    }
  });

  it('each change something', () => {
    for (const { id } of UPGRADES) {
      expect(gearOf(new Set([id])), id).not.toEqual(FIRST_GEAR);
    }
  });

  it('do what their texts say', () => {
    const gear = gearOf(new Set(UPGRADES.map(({ id }) => id)));
    expect(gear.hearts).toBe(HEARTS.atStart + 2);
    expect(upgradeById('battery').text).toContain('Half as much energy on top');
    expect(gear.energy).toBe(ENERGY.full * 1.5);
    expect(upgradeById('heat-shield').text).toContain('twice as long');
    expect(gear.heatShield).toBe(2);
    expect(gear.pulse.reach).toBeGreaterThan(PULSE.reach);
    expect(gear.pulse.stunSeconds).toBeGreaterThan(PULSE.stunSeconds);
  });
});

describe('the purse', () => {
  it('starts empty and counts every shard', () => {
    expect(shardsLeft(PLANETS, nothing)).toBe(0);
    const shards = new Set([0, 3, 7].map((index) => shardId(e.id, index)));
    expect(shardsLeft(PLANETS, { ...nothing, shards })).toBe(3);
  });

  it('counts the shards from the way to a planet, too', () => {
    const shards = new Set([shardId(e.id, 0), flightShardId(e.id, 0), flightShardId(e.id, 3), flightShardId('trappist-1h', 5)]);
    expect(shardsLeft(PLANETS, { ...nothing, shards })).toBe(4);
  });

  it('gets the reward only for a whole mission', () => {
    const almost = { ...nothing, steps: new Set(allSteps.slice(1)) };
    expect(shardsEarned(PLANETS, almost)).toBe(0);
    expect(shardsEarned(PLANETS, { ...nothing, steps: new Set(allSteps) })).toBe(adventure.mission.reward);
  });

  it('pays for what was built, and is never below zero', () => {
    const shards = new Set(adventure.shards.map((_, index) => shardId(e.id, index)));
    const steps = new Set(allSteps);
    const upgrades = new Set<string>(['jetpack']);
    const all = adventure.shards.length + adventure.mission.reward;
    expect(shardsLeft(PLANETS, { shards, steps, upgrades })).toBe(all - upgradeById('jetpack').cost);
    // Two open tabs may both have spent the same shards.
    expect(shardsLeft(PLANETS, { ...nothing, upgrades })).toBe(0);
  });

  it('knows what can be built', () => {
    const state = (id: UpgradeId, built: string[], left: number) =>
      stateOf(upgradeById(id), new Set(built), left);
    expect(state('jetpack', [], 24)).toBe('too-expensive');
    expect(state('jetpack', [], 25)).toBe('ready');
    expect(state('jetpack', ['jetpack'], 0)).toBe('built');
    expect(state('another-heart', [], 99)).toBe('waiting');
    expect(state('another-heart', ['extra-heart'], 99)).toBe('ready');
  });

  it('has enough for everything, even for every scarf', () => {
    const steps = new Set(PLANETS.flatMap(({ id }) => adventureOf(id)!.mission.steps.map((_, index) => stepId(id, index))));
    const shards = new Set(
      PLANETS.flatMap(({ id }) => [
        ...adventureOf(id)!.shards.map((_, index) => shardId(id, index)),
        ...Array.from({ length: SHARDS_PER_FLIGHT }, (_, index) => flightShardId(id, index)),
      ]),
    );
    const costs = [...UPGRADES, ...SCARVES].reduce((sum, { cost }) => sum + cost, 0);
    expect(shardsEarned(PLANETS, { shards, steps, upgrades: new Set() })).toBeGreaterThanOrEqual(costs);
    const upgrades = new Set(['scarf-sun']);
    const total = shardsEarned(PLANETS, { shards, steps, upgrades });
    expect(shardsLeft(PLANETS, { shards, steps, upgrades })).toBe(total - 30);
  });

  it('lets you wear only a scarf that you own', () => {
    expect(scarfOf('scarf-sun', new Set())).toBe(FIRST_SCARF);
    expect(scarfOf('scarf-sun', new Set(['scarf-sun'])).name).toBe('Sun');
    expect(scarfOf('nonsense', new Set(['nonsense']))).toBe(FIRST_SCARF);
  });

  it('can pay for the first upgrade after the first planet', () => {
    const first = adventure.shards.length + adventure.mission.reward;
    expect(first).toBeGreaterThanOrEqual(upgradeById('jetpack').cost);
  });
});

describe('the heat shield', () => {
  it('doubles the time in the heat, and does nothing against the cold', () => {
    const heat = { kind: 'heat', drainSeconds: 10, refillSeconds: 2 } as const;
    expect(1 - stepComfort(1, 'harsh', heat, 1, 2)).toBeCloseTo((1 - stepComfort(1, 'harsh', heat, 1)) / 2);
    expect(1 - stepComfort(1, 'pool', heat, 0.1, 2)).toBeCloseTo((1 - stepComfort(1, 'pool', heat, 0.1)) / 2);
    // Which upgrade helps against what is decided in one place.
    const everything = gearOf(new Set(['heat-shield', 'air-tank']));
    expect(protectionFrom('cold', everything)).toBe(1);
    expect(protectionFrom('heat', everything)).toBe(everything.heatShield);
    expect(protectionFrom('air', everything)).toBe(everything.airTank);
  });
});

/** In a sky without ground, wings carry you and nobody needs a jetpack. */
const WITH_GROUND = PLANETS.filter(({ layout }) => !layout.sky);

describe.each(WITH_GROUND)('the jetpack on $name', (planet) => {
  const layout = { ...planet.layout, stones: [] };
  const empty = { ...adventure, creatures: [], winds: [], phantoms: [], phantomWalls: [], roofs: [], flares: undefined };
  // Far away from the ship, where energy comes back slowly. And on dry land.
  const startX = layout.shipX + (layout.sea ? -330 : 330);

  function start(built: UpgradeId[] = ['jetpack']) {
    const terrain = buildTerrain(layout, empty);
    const run = new AdventureRun(empty, layout, terrain, { gear: gearOf(new Set(built)) });
    const walker: Walker = createWalker(terrain, startX);
    const press = (seconds: number, { jump = false, holdsJump = false } = {}): number => {
      let highest = Infinity;
      for (let t = 0; t < seconds; t += TICK) {
        const input = { direction: 0, jump: jump && t === 0, holdsJump, isHonest: false, pulse: false } as const;
        run.tick(walker, input, bodyFor(planet), TICK);
        highest = Math.min(highest, walker.y);
      }
      return highest;
    };
    return { run, walker, press, ground: walker.y };
  }

  it('starts with a second press in the air, and carries you far up', () => {
    const { run, walker, press, ground } = start();
    const jump = ground - press(0.3, { jump: true, holdsJump: true });
    expect(run.isJetting).toBe(false);
    press(0.05);
    press(1.2, { jump: true, holdsJump: true });
    expect(run.isJetting).toBe(true);
    expect(ground - walker.y).toBeGreaterThan(jump + 120);
    expect(walker.vy).toBeGreaterThanOrEqual(-MOST_SPEED);
    expect(run.vitals.energy).toBeLessThan(run.vitals.mostEnergy - JET.energyPerSecond);
  });

  it('never starts from one long press, or without the upgrade', () => {
    const { run, press } = start();
    press(0.6, { jump: true, holdsJump: true });
    expect(run.isJetting).toBe(false);
    const plain = start([]);
    plain.press(0.2, { jump: true, holdsJump: true });
    plain.press(0.05);
    plain.press(0.2, { jump: true, holdsJump: true });
    expect(plain.run.isJetting).toBe(false);
    expect(plain.run.vitals.energy).toBe(plain.run.vitals.mostEnergy);
  });

  it('ends when the battery is empty, below the top of the picture', () => {
    const { run, walker, press } = start(['jetpack', 'battery']);
    press(0.2, { jump: true, holdsJump: true });
    press(0.05);
    const highest = press(6, { jump: true, holdsJump: true });
    expect(run.isJetting).toBe(false);
    // It still floats up a bit after the flame is out, but the helmet stays in view.
    expect(highest).toBeGreaterThan(BODY.height);
    press(4);
    expect(walker.standingOn).not.toBeNull();
  });
});

/** It never gets faster than the jetpack or a jump, whichever is quicker. */
const MOST_SPEED = 481;

describe('a stronger pulse', () => {
  it('reaches farther and lasts longer', () => {
    const { reach, stunSeconds } = gearOf(new Set(['strong-pulse'])).pulse;
    const terrain = buildTerrain(e.layout, adventure);
    const stunnedBy = (built: UpgradeId[]): number => {
      const run = new AdventureRun(adventure, e.layout, terrain, { gear: gearOf(new Set(built)) });
      const crawler = run.creatures.find((it) => it instanceof Crawler)!;
      const walker = createWalker(terrain, crawler.x + (PULSE.reach + reach) / 2 + crawler.size);
      const press = (pulse: boolean): void =>
        void run.tick(walker, { direction: 0, jump: false, holdsJump: false, isHonest: false, pulse }, bodyFor(e), TICK);
      press(false);
      crawler.mood = 'digging';
      press(true);
      return crawler.stunnedFor;
    };
    expect(stunnedBy([])).toBe(0);
    expect(stunnedBy(['strong-pulse'])).toBeCloseTo(stunSeconds, 1);
  });
});
