import { ENERGY, GEAR, HEARTS, PULSE } from '../../config/adventureTuning';
import { HULL } from '../../config/flightTuning';
import type { Adventure } from '../../data/adventure';
import type { Hazard } from '../../data/types';
import type { UpgradeId } from '../../data/upgrades';

/** What the explorer and the ship have: how strong, how far and how long everything works. */
export interface Gear {
  hearts: number;
  energy: number;
  pulse: { reach: number; stunSeconds: number };
  hasJetpack: boolean;
  /** Heat fills up this many times slower. */
  heatShield: number;
  /** The air in the suit lasts this many times as long. */
  airTank: number;
  /** How many hits the ship takes. */
  plates: number;
}

/** @param built the names of all upgrades that were built */
export function gearOf(built: ReadonlySet<string>): Gear {
  const has = (id: UpgradeId): boolean => built.has(id);
  return {
    hearts: HEARTS.atStart + Number(has('extra-heart')) + Number(has('another-heart')),
    energy: ENERGY.full * (has('battery') ? GEAR.battery : 1),
    pulse: has('strong-pulse') ? GEAR.strongPulse : { reach: PULSE.reach, stunSeconds: PULSE.stunSeconds },
    hasJetpack: has('jetpack'),
    heatShield: has('heat-shield') ? GEAR.heatShield : 1,
    airTank: has('air-tank') ? GEAR.airTank : 1,
    plates: HULL.plates + (has('ship-armor') ? GEAR.shipArmor : 0),
  };
}

/** How many times longer the suit lasts against this hazard. */
export function protectionFrom(kind: Hazard['kind'], { heatShield, airTank }: Gear): number {
  if (kind === 'heat') return heatShield;
  return kind === 'air' ? airTank : 1;
}

/** The same in an adventure, where some suns burn hotter than in calm mode. */
export const enduranceIn = ({ heat = 1 }: Adventure, kind: Hazard['kind'], gear: Gear): number =>
  protectionFrom(kind, gear) / (kind === 'heat' ? heat : 1);

/** The suit as it comes out of the box. */
export const FIRST_GEAR: Gear = gearOf(new Set());
