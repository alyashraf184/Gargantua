import { describe, expect, it } from 'vitest';
import { HEARTS, MISSION, WISHLING } from '../src/config/adventureTuning';
import { adventureOf } from '../src/data/adventures';
import { planetById, PLANETS, SOURCES } from '../src/data/planets';
import { AdventureRun, buildTerrain, type AdventureOptions } from '../src/logic/adventure/adventureRun';
import { findAdventureProblems } from '../src/logic/adventure/check';
import { heightOf } from '../src/logic/adventure/missionRun';
import { isInDanger, perilAt } from '../src/logic/adventure/peril';
import {
  isMissionDone, itemId, missionProgress, shardId, shardsFound, stepId,
} from '../src/logic/adventure/saved';
import { createWalker } from '../src/logic/walker';
import { bodyFor, TICK } from './helpers';

const planet = planetById('trappist-1e');
const adventure = adventureOf(planet.id)!;
const { steps } = adventure.mission;
const ADVENTURE_PLANETS = PLANETS.filter(({ id }) => adventureOf(id));

function start(options: AdventureOptions = {}) {
  const terrain = buildTerrain(planet.layout, adventure);
  const run = new AdventureRun(adventure, planet.layout, terrain, { random: () => 0.5, ...options });
  const walker = createWalker(terrain, planet.layout.shipX);
  const wait = (seconds: number): void => {
    const input = { direction: 0, jump: false, holdsJump: false, isHonest: false, pulse: false } as const;
    for (let t = 0; t < seconds; t += TICK) run.tick(walker, input, bodyFor(planet), TICK);
  };
  const put = (x: number): void => void Object.assign(walker, createWalker(terrain, x));
  return { run, walker, wait, put };
}

describe('waking up at a stone', () => {
  it('leaves you alone until you move, because nobody is ready yet', () => {
    const { run, walker, wait } = start();
    const wishling = run.creatures.find(({ kind }) => kind === 'wishling')!;
    const next = (): void => {
      const x = wishling.x + 30;
      Object.assign(walker, createWalker(buildTerrain(planet.layout, adventure), x));
    };
    run.restart();
    next();
    wait(HEARTS.wakingSeconds - 0.5);
    expect(run.vitals.hearts).toBe(run.gear.hearts);
  });
});

describe('coming back to a mission later', () => {
  const saved = (...ids: string[]) => missionProgress(planet, adventure, new Set(ids));
  const doneUntil = (count: number): string[] =>
    Array.from({ length: count }, (_, index) => stepId(planet.id, index));

  it('starts at the beginning without a save', () => {
    expect(saved()).toEqual({ stepsDone: 0, items: [] });
  });

  it('goes on at the step where you stopped, with everything you had picked up', () => {
    expect(saved(...doneUntil(1), itemId(planet.id, 1, 2))).toEqual({ stepsDone: 1, items: [2] });
    expect(saved(...doneUntil(3))).toEqual({ stepsDone: 3, items: [] });
  });

  it('begins an escape again at the machine, because you always arrive at the ship', () => {
    const escape = steps.findIndex((step) => step.do === 'reach');
    expect(saved(...doneUntil(escape)).stepsDone).toBe(escape - 1);
  });

  it('knows when everything is done', () => {
    expect(isMissionDone(planet, adventure, new Set(doneUntil(steps.length)))).toBe(true);
    expect(isMissionDone(planet, adventure, new Set(doneUntil(steps.length - 1)))).toBe(false);
    expect(saved(...doneUntil(steps.length)).stepsDone).toBe(steps.length);
  });

  it('remembers single shards, and never mixes up two planets', () => {
    const shards = new Set([shardId(planet.id, 0), shardId(planet.id, 4), shardId('trappist-1h', 1)]);
    expect(shardsFound(planet, adventure, shards)).toEqual([0, 4]);
  });

  it('gives every shard, step and item a name of its own', () => {
    const names = ADVENTURE_PLANETS.flatMap(({ id }) => {
      const { shards, mission } = adventureOf(id)!;
      return [
        ...shards.map((_, i) => shardId(id, i)),
        ...mission.steps.flatMap((step, i) => [
          stepId(id, i),
          ...(step.do === 'collect' ? step.spots.map((_, item) => itemId(id, i, item)) : []),
        ]),
      ];
    });
    expect(new Set(names).size).toBe(names.length);
  });

  it('does not ask for a power cell that you already have', () => {
    const { run, wait } = start({ stepsDone: 1, items: [0, 1] });
    expect(run.mission.goalFrom(planet.layout.shipX)).toBe(5900);
    wait(1);
    expect(run.mission.collected.size).toBe(2);
  });
});

describe('losing during an escape', () => {
  it.each(ADVENTURE_PLANETS)('starts again at the machine and not at the finish: $name', (place) => {
    const data = adventureOf(place.id)!;
    data.mission.steps.forEach((step, index) => {
      if (step.do !== 'reach') return;
      const terrain = buildTerrain(place.layout, data);
      const run = new AdventureRun(data, place.layout, terrain, { stepsDone: index });
      const start = { x: run.restartX, y: terrain.groundY(run.restartX) };
      const finish = { x: step.x, y: heightOf(step, terrain) };
      expect(Math.hypot(finish.x - start.x, finish.y - start.y)).toBeGreaterThan(MISSION.arriveReach * 2);
      expect(run.mission.update(TICK, start.x, start.y)).toBeUndefined();
      expect(run.mission.done).toBe(index);
    });
  });

  it('gives you the whole time again', () => {
    const escape = steps.findIndex((step) => step.do === 'reach');
    const { run, wait, put } = start({ stepsDone: escape });
    put(run.restartX);
    wait(5);
    const full = (steps[escape] as { within?: number }).within!;
    expect(run.mission.left).toBeLessThan(full - 4);
    run.restart();
    expect(run.mission.left).toBe(full);
    expect(run.mission.isDone).toBe(false);
  });

  it('never happens in the light of a normal flare', () => {
    const escape = steps.findIndex((step) => step.do === 'reach');
    const { run, wait, put } = start({ stepsDone: escape - 1 });
    wait(adventure.flares!.first + 1);
    expect(run.flares!.stage).toBe('warning');
    put(6220);
    run.useMachine();
    expect(run.isEscaping).toBe(true);
    expect(run.flares!.stage).toBe('quiet');
    wait(20);
    expect(run.flares!.stage).toBe('quiet');
  });

  it('is found by the check if the data makes no sense', () => {
    const broken = { ...adventure, mission: { ...adventure.mission, steps: [steps[1]!, steps[4]!] } };
    expect(findAdventureProblems(planet, broken, SOURCES).join(' ')).toContain('does not begin at a machine');
  });
});

describe('knowing what is after you', () => {
  it('is quiet at the start', () => {
    const { run, walker } = start();
    expect(perilAt(run, walker.x, walker.y)).toBeUndefined();
    expect(isInDanger(run, walker.x, walker.y)).toBe(false);
  });

  it('warns of a flare, but not in the shade', () => {
    const { run, walker, wait, put } = start();
    wait(adventure.flares!.first + 0.1);
    expect(perilAt(run, walker.x, walker.y)).toBe('hidden-from-flare');
    expect(isInDanger(run, walker.x, walker.y)).toBe(false);
    put(4200);
    expect(perilAt(run, walker.x, walker.y)).toBe('flare');
    expect(isInDanger(run, walker.x, walker.y)).toBe(true);
  });

  it('notices a creature that comes closer', () => {
    const { run, walker, wait, put } = start();
    put(3450);
    wait(0.5);
    // It has only opened its eyes. There is no reason to be afraid yet.
    expect(perilAt(run, walker.x, walker.y)).toBeUndefined();
    wait(WISHLING.wakingSeconds);
    expect(perilAt(run, walker.x, walker.y)).toBe('creature');
  });
});
