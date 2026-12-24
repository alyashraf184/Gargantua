import type { LandingFault, Touchdown } from '../logic/lander';

/** Everything the game says about landing. Always kind: the ship just bounces. */

interface BumpText {
  /** One is picked for every bump. */
  jokes: readonly string[];
  problem: string;
  tip: string;
}

export const BUMPS: Readonly<Record<LandingFault, BumpText>> = {
  'too-fast': {
    jokes: [
      'Boing.',
      'Good news: this planet is very solid.',
      'The ground was closer than it looked.',
      'The ship is fine. Its pride needs a minute.',
      'The plant in the window held on tight.',
      'That was more of a hello than a landing.',
    ],
    problem: 'A bit too fast.',
    tip: 'Start the engine a little earlier.',
  },
  'too-sideways': {
    jokes: [
      'The ship thought it had skates on.',
      'Nice slide. Now with less sliding.',
      'The ship could not decide where to stand.',
      'Parking is hard. Parking a spaceship is harder.',
    ],
    problem: 'A bit too sideways.',
    tip: 'Lean against the drift, then use the engine.',
  },
  'too-tilted': {
    jokes: [
      'Standing on one leg is for flamingos.',
      'The ship took a very deep bow.',
      'The ship leaned in for a hug.',
      'All the books slid to one side again.',
    ],
    problem: 'A bit too tilted.',
    tip: 'Let go of A and D near the ground. The ship straightens itself.',
  },
};

export const AUTOPILOT_OFFER = 'Want a hand? The autopilot loves this part.';

/** What we say after a good landing. */
export function praiseFor({ soft, betweenLights }: Touchdown, byAutopilot: boolean): string {
  if (byAutopilot) return 'The autopilot is quietly proud.';
  if (soft && betweenLights) return 'Soft as a pillow, right between the lamps.';
  if (soft) return 'So soft that the dust hardly noticed.';
  if (betweenLights) return 'Right between the lamps.';
  return 'Nicely done.';
}

/** Tells the player what this planet's gravity means for the landing. */
export function gravityNote(relativeGravity: number): string {
  const percent = Math.round(relativeGravity * 100);
  if (relativeGravity < 0.7) {
    return `Things weigh only ${percent}% of what they do on Earth. You fall slowly here.`;
  }
  if (relativeGravity <= 1.3) {
    return `Things weigh ${percent}% of what they do on Earth. A gentle place to land.`;
  }
  const times = relativeGravity.toFixed(1);
  return `Things weigh ${times} times what they do on Earth. You fall fast, so brake early.`;
}
