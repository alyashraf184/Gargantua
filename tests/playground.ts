import { Random } from '../src/art/random';
import type { Adventure } from '../src/data/adventure';
import { adventureOf } from '../src/data/adventures';
import { planetById } from '../src/data/planets';
import { AdventureRun, buildTerrain, type AdventureInput } from '../src/logic/adventure/adventureRun';
import type { AdventureEvent } from '../src/logic/adventure/events';
import type { Gear } from '../src/logic/adventure/gear';
import { createWalker } from '../src/logic/walker';
import { bodyFor, TICK } from './helpers';

/** Chance that is the same in every run of the tests. */
export function fixed(seed: number): () => number {
  const random = new Random(seed);
  return () => random.next();
}

export interface AdventureStart {
  /** Parts of the adventure to replace. */
  changes?: Partial<Adventure>;
  stepsDone?: number;
  gear?: Gear;
}

const NO_KEYS: AdventureInput = { direction: 0, jump: false, holdsJump: false, isHonest: false, pulse: false };

/** Starts an adventure on a real planet, in which a test can put the explorer anywhere. */
export function startAdventure(planetId: string, { changes, ...options }: AdventureStart = {}) {
  const planet = planetById(planetId);
  const planned = adventureOf(planetId);
  if (!planned) throw new Error(`There is no adventure on ${planetId}.`);
  const adventure: Adventure = { ...planned, ...changes };
  const body = bodyFor(planet);
  const terrain = buildTerrain(planet.layout, adventure);
  const run = new AdventureRun(adventure, planet.layout, terrain, { random: fixed(1), ...options });
  const walker = createWalker(terrain, planet.layout.shipX);
  const events: AdventureEvent[] = [];

  const put = (x: number, y = terrain.groundY(x)): void => {
    Object.assign(walker, createWalker(terrain, x), { y });
  };
  /** @param look called after every tick */
  const play = (seconds: number, keys: Partial<AdventureInput> = {}, look?: () => void): void => {
    for (let t = 0; t < seconds; t += TICK) {
      run.tick(walker, { ...NO_KEYS, ...keys }, body, TICK);
      events.push(...run.takeEvents());
      look?.();
    }
  };
  /** Everything that happened, in short words like "hurt crawler" or "geyser throws". */
  const kinds = (): string[] =>
    events.map((it) => {
      if ('by' in it) return `${it.kind} ${it.by}`;
      return 'what' in it ? `${it.kind} ${it.what}` : it.kind;
    });
  return { adventure, terrain, run, walker, body, events, put, play, kinds };
}
