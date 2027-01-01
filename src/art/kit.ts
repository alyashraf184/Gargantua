import type Phaser from 'phaser';
import type { Loop } from '../audio/gameAudio';
import type { Adventure, HandsOn } from '../data/adventure';
import type { Planet, ScanTarget } from '../data/types';
import type { Terrain } from '../logic/terrain';
import type { Stage } from '../surface/stage';
import { onScreen } from '../view';
import type { Point } from './field';
import type { Pictures } from './pictures';
import type { Puffs } from './puffs';
import type { SingingStones } from './singingStones';
import type { FloeArt } from './water/floeArt';

/** Everything an artist needs to draw a planet's surface. */
export interface ArtKit {
  scene: Phaser.Scene;
  stage: Stage;
  pictures: Pictures;
  planet: Planet;
  /** The dangerous side of the planet. Missing in calm mode. */
  adventure: Adventure | undefined;
  terrain: Terrain;
  /** True if the player asked for less motion. It can change at any time. */
  isStill: () => boolean;
}

/** The part of the kit that is enough for things that do not stand on a planet. */
export type PictureKit = Pick<ArtKit, 'scene' | 'stage' | 'pictures' | 'isStill'>;

/** What the art gets to know, every frame. */
export interface Moment {
  /** Since the last frame. */
  seconds: number;
  /** Since the player arrived. */
  time: number;
  /** Top left corner of the view. */
  scrollX: number;
  scrollY: number;
  /** How far the view has stepped back. See view.ts. */
  back: number;
  /** How far the view is along the world: 0 at the left end, 1 at the right. */
  along: number;
  /** How dark a big moment of the sky makes the painted world, from 0 to 1. */
  dusk: number;
  /** The wind, from 0 (calm) to 1 (a strong gust). Always calm for less motion. */
  gust: number;
  explorer: {
    x: number;
    y: number;
    /** True at the moment a boot touches the ground. */
    stepped: boolean;
    /** Pixels per second. Both are 0 if left out, and `facing` is 1. */
    vx?: number;
    vy?: number;
    facing?: -1 | 1;
    /** True while the explorer sits at one of Lima's camps. */
    isAtTea?: boolean;
  };
  /** What the hands work on right now, as long as the key is held. */
  hands?: Handling | undefined;
  /** Something big is happening right here. The background steps back, so that nobody gets confused. */
  isTense?: boolean;
  /** Only in the moment when something sudden happens: a pulse, or a heavy landing. */
  fright?: { x: number; y: number; reach: number } | undefined;
}

/** Somebody repairs a machine, turns something, or reads it with the scanner. */
export interface Handling {
  does: HandsOn;
  /** From 0 to 1. It falls back to 0 if somebody lets go. */
  progress: number;
  /** The number of the thing that is turned. */
  item?: number | undefined;
  /** The tool hits the machine in this very moment. */
  hasHit: boolean;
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

/** The darkness below a roof of stone. */
export interface Shade {
  image: Phaser.GameObjects.Image;
  /** Height of the roof, and of the ground below it. */
  top: number;
  bottom: number;
}

/** Water that is deep enough to dive. */
export interface WaterArt extends Living {
  /** Something fell in here, or jumped out. The strength runs from 0 to 1. */
  splash(x: number, strength: number): void;
  /** @param brightness 0 is the usual dark of the deep. At 1, something down there gives a lot of light. */
  lightUp(brightness: number): void;
}

/** A mountain that can wake up. */
export interface VolcanoArt extends Living {
  /** 0 only smokes, around 0.4 it glows and grumbles, and at 1 it throws out fire. */
  wake(level: number): void;
  readonly isAwake: boolean;
  /** Where its name tag goes on the screen. */
  label(moment: Pick<Moment, 'scrollX' | 'scrollY'>): Point;
}

/** The scenery of one kind of world. */
export interface WorldArt extends SkyArt {
  readonly stones: SingingStones;
  /** What the sky does once all stones sing. Its strength runs from 0 to 1. */
  readonly chorus: { strength: number };
  readonly puffs: Puffs;
  /** Where it is dark, if there are roofs. Something that glows can light it up. */
  readonly shades?: readonly Shade[];
  readonly water?: WaterArt;
  /** Ice that swims on the water. */
  readonly floes?: FloeArt;
  readonly volcano?: VolcanoArt;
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
  return (moment) => ({ ...onScreen(moment, x, y), radius: radius / (1 + moment.back) });
}

/** The dark of deep water swallows everything. Only what gives light stays visible in it. */
export const glowDepth = ({ terrain }: Pick<ArtKit, 'terrain'>, usual: number): number =>
  terrain.sea === undefined ? usual : DEPTH.glowing;

/** What is drawn in front of what. Higher numbers are closer to the player. */
export const DEPTH = {
  sky: 0,
  skyObjects: 10,
  far: 20,
  /** Everything far away that is under water. */
  water: 30,
  behindLand: 40,
  land: 50,
  onLand: 60,
  targets: 70,
  ship: 80,
  explorer: 90,
  /** The dark of deep water, and what still shines in it. */
  dark: 96,
  glowing: 97,
  air: 100,
  marks: 110,
} as const;
