import type Phaser from 'phaser';
import type { Loop } from '../audio/gameAudio';
import type { Planet, ScanTarget } from '../data/types';
import type { Terrain } from '../logic/terrain';
import type { Stage } from '../surface/stage';
import type { Pictures } from './pictures';
import type { Puffs } from './puffs';
import type { SingingStones } from './singingStones';

/** Everything an artist needs to draw a planet's surface. */
export interface ArtKit {
  scene: Phaser.Scene;
  stage: Stage;
  pictures: Pictures;
  planet: Planet;
  terrain: Terrain;
  /** True if the player asked for less motion. It can change at any time. */
  isStill: () => boolean;
}

/** What the art gets to know, every frame. */
export interface Moment {
  /** Since the last frame. */
  seconds: number;
  /** Since the player arrived. */
  time: number;
  /** Top left corner of the view. */
  scrollX: number;
  scrollY: number;
  /** How far the view is along the world: 0 at the left end, 1 at the right. */
  along: number;
  /** The wind, from 0 (calm) to 1 (a strong gust). Always calm for less motion. */
  gust: number;
  explorer: {
    x: number;
    y: number;
    /** True at the moment a boot touches the ground. */
    stepped: boolean;
  };
}

/** A round spot on the screen, in screen pixels. */
export interface ScreenSpot {
  x: number;
  y: number;
  radius: number;
}

/** Something that moves by itself. */
export interface Living {
  update(moment: Moment): void;
}

/** A sky with its star. */
export interface SkyArt extends Living {
  /** Where the star is right now. */
  star(): ScreenSpot;
}

/** The scenery of one kind of world. */
export interface WorldArt extends SkyArt {
  readonly stones: SingingStones;
  /** What the sky does once all stones sing. Its strength runs from 0 to 1. */
  readonly chorus: { strength: number };
  readonly puffs: Puffs;
}

/** What someone needs to know to draw a scan target. */
export interface TargetSite {
  kit: ArtKit;
  target: ScanTarget;
  /** The spot to stand on. */
  x: number;
  y: number;
  world: WorldArt;
}

/** One scan target on the surface. */
export interface TargetView {
  /** Where the scan ring goes. */
  ring(moment: Moment): ScreenSpot;
  /** @param closeness 0 far away, 1 right next to it. */
  update?(moment: Moment, closeness: number): void;
  /** A sound that gets louder as you come closer. */
  sound?: {
    loop: Loop;
    /** From 0 to 1, for a sound that comes and goes by itself. */
    strength?: () => number;
  };
}

export type DrawTarget = (site: TargetSite) => TargetView;

/** The ring for something that has a fixed place in the world. */
export function ringInWorld(x: number, y: number, radius: number): TargetView['ring'] {
  return ({ scrollX, scrollY }) => ({ x: x - scrollX, y: y - scrollY, radius });
}

/** What is drawn in front of what. Higher numbers are closer to the player. */
export const DEPTH = {
  sky: 0,
  skyObjects: 10,
  far: 20,
  behindLand: 40,
  land: 50,
  onLand: 60,
  targets: 70,
  ship: 80,
  explorer: 90,
  air: 100,
  marks: 110,
} as const;
