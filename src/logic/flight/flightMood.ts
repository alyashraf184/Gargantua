import { NO_MOOD, type Mood } from '../../audio/gameAudio';
import type { FlightRun } from './flightRun';

/** Every singing stone brings as many new voices along as a discovery on a planet. */
const VOICES_PER_STONE = 0.2;
/** From this far away, you can already hear a little of what the next stone will bring. */
const HINT_FROM = 1_600;
/** The music only gets news in steps, or it would be busy with nothing else. */
const inSteps = (value: number, steps: number): number => Math.round(value * steps) / steps;

/** What the music has to know during a flight. */
export function flightMood({ course, distance, ship, speed, beaconsPassed, flares, jellies, vitals }: FlightRun): Mood {
  const { beacons } = course;
  const next = beacons[beaconsPassed];
  const isFollowed = jellies.swimming.some(({ isHappy }) => !isHappy);
  return {
    ...NO_MOOD,
    discoveries: beaconsPassed * VOICES_PER_STONE,
    stones: beaconsPassed / beacons.length,
    // The last plate counts as danger, too. It sounds like a heart that beats faster.
    isInDanger: flares.stage !== 'quiet' || isFollowed || vitals.hearts === 1,
    pace: inSteps(Math.min(1, speed / course.speed), 4),
    hint: next ? inSteps(Math.max(0, 1 - (next.x - distance - ship.x) / HINT_FROM), 5) : 0,
  };
}
