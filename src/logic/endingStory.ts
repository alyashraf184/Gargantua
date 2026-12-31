import { ENDING } from '../config/tuning';
import { ramp } from './ease';

/** When things happen in the ending. All times are in seconds. */

export interface Caption {
  from: number;
  to: number;
  text: string;
}

/** Quiet lines during the flight. There is always a long pause between two. */
export const CAPTIONS: readonly Caption[] = [
  { from: 10, to: 17, text: 'Something ahead gives off no light at all.' },
  { from: 23, to: 31, text: 'You only notice it because the stars around it look wrong.' },
  { from: 37, to: 45, text: 'It bends their light. Every glowing ring is a star hiding behind the dark.' },
  { from: 51, to: 58, text: 'Some of them are old friends. You have stood under their light.' },
  { from: 64, to: 71, text: 'And there, in front of the dark, one small light is blinking.' },
];

/** The line to show at a moment of the flight, if there is one. */
export function captionAt(seconds: number): Caption | undefined {
  return CAPTIONS.find(({ from, to }) => seconds >= from && seconds < to);
}

/** Everything that changes when Reality View is pressed one last time. */
export interface RevealState {
  /** The faint mirror image inside the dark circle. 1 is there, 0 is gone. */
  pond: number;
  /** How far you can look through the dark circle. 1 is all the way. */
  open: number;
  /** How much the light is still bent. At 0 every star is in its true place. */
  bend: number;
  /** The rings of captured light. */
  rings: number;
  /** The wireframe of what is left of Gargantua. */
  wire: number;
  /** The names of the real stars. */
  labels: number;
}

export function revealAt(seconds: number): RevealState {
  const total = ENDING.revealSeconds;
  return {
    pond: 1 - ramp(seconds, 0, total * 0.12),
    // Only opens once the mirror image is gone, so the two never mix.
    open: ramp(seconds, total * 0.12, total * 0.55),
    bend: 1 - ramp(seconds, total * 0.12, total * 0.9),
    rings: 1 - ramp(seconds, 0, total * 0.5),
    wire: ramp(seconds, total * 0.05, total * 0.6),
    labels: ramp(seconds, total * 0.78, total),
  };
}
