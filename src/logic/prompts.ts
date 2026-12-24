/** A short hint on the screen: which keys to press, and what they do. */
export interface Prompt {
  /** The keys to show, such as ['A', 'D']. */
  keys: string[];
  text: string;
}

/** What the player has already tried since the game was opened. */
export interface Practice {
  walked: boolean;
  jumped: boolean;
  openedLogbook: boolean;
  usedReality: boolean;
}

export interface Situation {
  /** Scans on all planets together. */
  totalScans: number;
  nearby: 'new-target' | 'known-target' | 'ship' | undefined;
  /** True in front of a step that is too high to walk over. */
  isAtStep: boolean;
  /** False where you are so heavy that every jump is a small one. */
  canJumpHigher: boolean;
  isPlanetComplete: boolean;
}

/**
 * Somebody who comes back with a few scans knows these things already, so each
 * lesson is only given while the number of scans is in this range.
 */
const LESSONS = {
  basics: { from: 0, to: 2 },
  logbook: { from: 1, to: 4 },
  reality: { from: 2, to: 6 },
} as const;

/**
 * Picks the one hint that helps most right now. This is how the game teaches
 * its keys: one at a time, at the moment each of them becomes useful.
 */
export function choosePrompt(situation: Situation, practice: Practice): Prompt | null {
  const { totalScans, nearby, isAtStep, canJumpHigher, isPlanetComplete } = situation;
  const isTimeFor = ({ from, to }: { from: number; to: number }): boolean =>
    totalScans >= from && totalScans <= to;

  if (isTimeFor(LESSONS.basics) && !practice.walked) return { keys: ['A', 'D'], text: 'Walk' };
  if (nearby === 'new-target') return { keys: ['E'], text: 'Hold to scan' };
  if (nearby === 'ship') return { keys: ['E'], text: 'Hold to fly back to the star map' };
  if (isTimeFor(LESSONS.basics) && !practice.jumped && isAtStep) {
    return { keys: ['Space'], text: canJumpHigher ? 'Jump. Hold it to go higher.' : 'Jump' };
  }
  if (isTimeFor(LESSONS.logbook) && !practice.openedLogbook) {
    return { keys: ['L'], text: 'Read your logbook' };
  }
  if (isTimeFor(LESSONS.reality) && !practice.usedReality) {
    return { keys: ['R'], text: 'See what is real here' };
  }
  if (nearby === 'known-target') return { keys: ['E'], text: 'Hold to read it again' };
  if (isPlanetComplete) {
    return { keys: [], text: 'You found everything here. Your ship is waiting.' };
  }
  return null;
}
