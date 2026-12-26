import type { FlightHarm } from '../logic/flight/flightRun';

/** Everything the game says about a crash. Always kind: the ship can take it. */
export const CRASHES: Readonly<Record<FlightHarm, readonly string[]>> = {
  rock: [
    'The ship says the rock started it.',
    'We found a rock. With the front.',
    'That rock did not even say sorry.',
    'Small dent, big story.',
  ],
  comet: [
    'Direct hit. Somebody has good aim.',
    'That snowball was in a hurry.',
    'Next time, we throw one back.',
  ],
  jelly: [
    'It only wanted a hug.',
    'The jelly feels bad about it, too.',
    'Too much love for one engine.',
  ],
  flare: [
    'That flare was too bright for us.',
    'Next time, we hide behind a giant.',
  ],
};

export const FROM_THE_STONE = 'Back to the last stone. Your shards are safe.';
export const FROM_THE_START = 'Back to the start. Your shards are safe.';

export const AUTOPILOT_OFFER = 'Want a break? The autopilot knows a long way around.';

/** One more line for a flight without a hit that found every shard. */
export const PERFECT_FLIGHT = 'A perfect flight, and it earns you a medal!';

/** What we say when the way is done. @param hits how often something hit the ship on the whole way */
export function praiseFor(hits: number): string {
  if (hits === 0) return 'Not a single scratch!';
  if (hits <= 2) return 'Hardly a scratch!';
  if (hits <= 5) return 'A few dents. They look good on us.';
  return 'We made it, and what a ride!';
}
