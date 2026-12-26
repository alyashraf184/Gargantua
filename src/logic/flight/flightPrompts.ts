import type { Prompt } from '../prompts';
import type { RockPlan } from './course';
import type { FlightRun } from './flightRun';

/** What the pilot has already tried since the game was opened. */
export interface PilotPractice {
  steered: boolean;
  /** Made a hole in a curtain of small rocks. */
  usedPulse: boolean;
  /** Looked closely in front of a wall that is only imagined. */
  usedReality: boolean;
}

/** A closed way gets its hint when it is this close to the ship, in pixels. */
const HINT_FROM: Readonly<Record<NonNullable<RockPlan['opensWith']>, number>> = { pulse: 620, reality: 760 };

/** What opens the closed way right ahead, if there is one. */
export function closedWayAhead({ rocks, ship, distance }: FlightRun): RockPlan['opensWith'] {
  const closed = rocks.near.find(({ plan: { opensWith }, x, isBroken }) => {
    const ahead = x - distance - ship.x;
    return opensWith !== undefined && !isBroken && ahead > 0 && ahead < HINT_FROM[opensWith];
  });
  return closed?.plan.opensWith;
}

/** Picks the one hint that helps the pilot most right now. */
export function flightPrompt(run: FlightRun, practice: PilotPractice, isHonest: boolean): Prompt | null {
  if (run.flares.stage !== 'quiet') {
    return run.isInShade(isHonest)
      ? { keys: [], text: 'Good. Stay in the shade until the light is gone.' }
      : { keys: [], text: 'A flare! Hide in the shade of a giant.' };
  }
  if (!practice.steered) return { keys: ['W', 'A', 'S', 'D'], text: 'Steer the ship' };
  const closed = closedWayAhead(run);
  if (closed === 'pulse' && !practice.usedPulse) return { keys: ['F'], text: 'Get close, then send a pulse' };
  if (closed === 'reality' && !practice.usedReality) return { keys: ['R'], text: 'Look closely, and fly right through' };
  return null;
}
