import { adventureOf } from '../data/adventures';
import { FINALE } from '../data/finale';
import { MESSAGES, QUEST } from '../data/story';
import type { Planet } from '../data/types';
import { UPGRADES } from '../data/upgrades';
import { shardsLeft, type Belongings } from './adventure/purse';
import { countFound, isPlanetComplete } from './progress';
import { MET_LIMA_ID } from './save';
import { isStopDone, isTripOver, nextStop, type Travels } from './trip';

/**
 * What to do right now, in a few words. There is always exactly one goal, on every
 * screen of the game, and it always says what it is good for.
 */
export interface Goal {
  /** The bigger thing that it belongs to. */
  about: string;
  text: string;
  /** How many of the things to find are found. */
  found?: { count: number; total: number };
  /** Seconds left, if there is a countdown. */
  left?: number;
  /** How close something hidden is, from 0 to 1. */
  loudness?: number;
  /** It does not come up big, because something else has the middle of the picture. */
  isSoft?: boolean;
  /** How many steps are behind you. Only if this number grows, the last goal was reached. */
  step?: number;
}

/** What the whole trip is for. Nobody has to look for somebody who was found already. */
export const questOf = (steps: ReadonlySet<string>): string => (steps.has(MET_LIMA_ID) ? FOUND : QUEST);
const FOUND = 'You found Lima';

export const goBack = (steps: ReadonlySet<string>): Goal => ({ about: questOf(steps), text: 'Go back to the ship' });
export const listen = (steps: ReadonlySet<string>): Goal => ({ about: questOf(steps), text: 'Listen to Lima', isSoft: true });

/** The lights that are on again, by their number. One for every machine that works, or in calm mode for every planet you know. */
export function lightsOn(planets: readonly Planet[], travels: Travels, isCalm: boolean): Set<number> {
  const isOn = (planetId: string): boolean => {
    const planet = planets.find(({ id }) => id === planetId);
    return planet !== undefined && isStopDone(planet, travels, isCalm);
  };
  return new Set(MESSAGES.map((_, index) => index).filter((index) => isOn(MESSAGES[index].planetId)));
}

/** What to do on the star map. */
export function mapGoal(
  planets: readonly Planet[],
  save: Travels & Belongings & { endingSeen: boolean; endingOpen: boolean },
  isCalm: boolean,
): Goal {
  const next = nextStop(planets, save, isCalm);
  if (save.steps.has(MET_LIMA_ID)) {
    return { about: FOUND, text: next ? 'Discover what is left' : 'Fly wherever you like' };
  }
  const isOver = isTripOver(planets, save);
  // Whoever saw the end before there was a story knows the name of that place. But first come her messages.
  if (save.endingSeen && isOver) return { about: QUEST, text: `Fly to ${FINALE.title}` };
  if (isOver || (save.endingOpen && !save.endingSeen)) return { about: QUEST, text: 'Fly to her last signal' };
  if (!next) return { about: QUEST, text: 'Follow her signal' };
  const needs = isCalm ? undefined : adventureOf(next.id)?.needs;
  if (!needs || save.upgrades.has(needs.upgrade)) return { about: QUEST, text: `Fly to ${next.name}` };
  const { name, cost } = UPGRADES.find(({ id }) => id === needs.upgrade)!;
  const shards = shardsLeft(planets, save);
  const about = `To reach ${next.name}`;
  if (shards >= cost) return { about, text: `Build the ${name.toLowerCase()} in the workshop` };
  return { about, text: 'Collect shards on any planet', found: { count: shards, total: cost } };
}

/** What to do on a planet in calm mode, where there are no missions. */
export function calmGoal(planet: Planet, travels: Travels): Goal {
  if (isPlanetComplete(planet, travels.scans)) return { ...goBack(travels.steps), step: 1 };
  const total = planet.targets.length;
  const found = { count: countFound(planet, travels.scans), total };
  return { about: questOf(travels.steps), text: `Make ${total} discoveries here`, found, step: 0 };
}

/** On the way there. */
export const flightGoal = (planet: Planet, steps: ReadonlySet<string>): Goal => ({
  about: questOf(steps),
  text: `Fly to ${planet.name}`,
});
export const landingGoal = (planet: Planet, steps: ReadonlySet<string>): Goal => ({
  about: questOf(steps),
  text: `Land on ${planet.name}`,
});
