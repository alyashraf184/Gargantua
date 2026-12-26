import type { DangerNote } from './adventure';

/**
 * The shapes of a flying level: what comes toward the ship on its way to a
 * planet. A flight has three legs, with a singing stone between two of them.
 */

export type RockSize = 'small' | 'medium' | 'large' | 'giant';

/** One stretch of the way. They come one after the other. */
export type FlightPart = {
  /** Said by the ship when this part comes into view. */
  radio?: string;
  /** A crystal shard waits here. */
  shard?: true;
} & (
  /** Loose rocks with a free way between them. */
  | {
      kind: 'rocks';
      length: number;
      /** How many for every 1,000 pixels. */
      density: number;
      sizes: readonly RockSize[];
      /** They fly up or down while they come closer, this many pixels for every pixel of the way. */
      drift?: number;
    }
  /** Columns of rocks, each with one hole. */
  | {
      kind: 'gates';
      count: number;
      /** Height of the hole. */
      gap: number;
      /** The holes move up and down by this much. */
      swing?: number;
      /** Both halves close like a mouth, each of them by this much. */
      bite?: number;
    }
  /** A long cave between two walls of rock. */
  | { kind: 'tunnel'; length: number; width: number }
  /** A curtain of small rocks without any hole. A pulse makes one. */
  | { kind: 'crumbs' }
  /** Big rocks from top to bottom. Only Reality View helps. */
  | { kind: 'wall' }
  /** Comets, one after the other, that aim at the ship. */
  | {
      kind: 'comets';
      count: number;
      /** Pixels of the way between two of them. */
      apart: number;
    }
  /** Streams that push the ship up or down, one after the other. */
  | {
      kind: 'streams';
      count: number;
      /** How fast they carry a ship that does not steer. */
      push: number;
    }
  /** The star bursts. The ship brakes, and giant rocks give shade. */
  | { kind: 'flare' }
  /** Creatures that follow the warm engine. */
  | { kind: 'jellies'; count: number }
);

export interface FlightLeg {
  /** Said by the ship at the start. */
  radio: string;
  parts: readonly FlightPart[];
}

export interface FlightPlan {
  title: string;
  /** How fast the ship travels here. The first flight has a pace of 1. */
  pace: number;
  legs: readonly FlightLeg[];
  /** Said by the ship when it is through. */
  arrival: string;
  /** For the logbook: what is real out here, and what is not. */
  notes: readonly DangerNote[];
}
