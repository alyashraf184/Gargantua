import type { Practice } from '../prompts';
import type { Walker } from '../walker';
import type { AdventureRun } from './adventureRun';

/**
 * Notes down what the player just did for the first time, so that no hint comes
 * twice.
 *
 * @param isHonest true while Reality View is on. Then rising air carries nobody.
 */
export function learnFrom(
  { winds, sincePulse, isJetting }: AdventureRun,
  { x, y, vx, vy, standingOn }: Walker,
  isHonest: boolean,
  practice: Practice,
): void {
  const isInTheAir = standingOn === null;
  practice.usedPulse ||= sincePulse < 1;
  practice.usedJetpack ||= isJetting;
  practice.rodeGust ||= isInTheAir && vx > 0 && winds.gustFor(x, y) === 'here';
  practice.rodeRisingAir ||= isInTheAir && vy < 0 && !isHonest && winds.liftAt(x, y) > 0;
}
