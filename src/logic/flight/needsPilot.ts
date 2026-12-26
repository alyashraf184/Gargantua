import { flightOf } from '../../data/flights';
import type { Settings } from '../settings';

/**
 * Do you fly to this planet yourself? If not, the autopilot takes its long way
 * around all trouble, and you enjoy the view.
 */
export function needsPilot(planetId: string, { calmMode, autoLand }: Readonly<Settings>): boolean {
  return flightOf(planetId) !== undefined && !calmMode && !autoLand;
}
