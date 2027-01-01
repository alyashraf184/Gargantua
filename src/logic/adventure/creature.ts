import type { CreatureKind } from '../../data/adventure';
import type { Terrain } from '../terrain';

/** What a creature notices about the explorer. */
export interface Prey {
  /** The feet. */
  x: number;
  y: number;
  isOnGround: boolean;
  /**
   * False if the explorer cannot be found: next to the ship, or in Reality View,
   * where imagined creatures have no power.
   */
  isFair: boolean;
}

/** Something a creature did that can be heard or seen. */
export type CreatureNews = 'notices' | 'warns' | 'strikes' | 'lands' | 'hides';

/** What all imagined creatures have in common. */
export interface Creature {
  readonly kind: CreatureKind;
  /** The middle of its body. */
  readonly x: number;
  readonly y: number;
  /** Radius of its body. */
  readonly size: number;
  readonly facing: -1 | 1;
  /** Touching it hurts right now. */
  readonly isDangerous: boolean;
  /** Seconds left in which it only sees stars. */
  readonly stunnedFor: number;
  /** What it is doing, and for how many seconds already. */
  readonly mood: string;
  readonly since: number;
  step(seconds: number, prey: Prey, terrain: Terrain): CreatureNews | undefined;
  /**
   * @param seconds how long it only sees stars
   * @returns false if the pulse did nothing.
   */
  stun(terrain: Terrain, seconds: number): boolean;
  /** Back to where it lives. */
  reset(): void;
}

/** What a creature does while it is after you. */
const HUNTING: ReadonlySet<string> = new Set([
  'toddling',
  'swelling',
  'bursting',
  'warning',
  'leaping',
  'aiming',
  'diving',
  'sliding',
  'curling',
  'rolling',
  'lunging',
]);

export const isHunting = ({ mood }: Creature): boolean => HUNTING.has(mood);
