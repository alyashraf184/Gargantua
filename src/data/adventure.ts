import type { Ledge, Stretch, Tag } from './types';
import type { UpgradeId } from './upgrades';

/** When something comes that comes again and again. */
export interface RhythmPlan {
  /** Seconds until the first warning, and from the end of one time to the next warning. */
  first: number;
  every: number;
}

/**
 * The shapes of everything that makes a planet dangerous. All of it lies on top
 * of the calm planet: Calm mode simply leaves it out.
 */

/** A place in the world. Without y, it is on the ground. */
export interface Spot {
  x: number;
  y?: number;
}

/** Where a shard is. */
export interface ShardSpot extends Spot {
  /** True if it hangs in the air, so that somebody has to fly through it. */
  isFlying?: boolean;
}

/** Something alive. Nobody has found life out there, so we made up all of them. */
export type CreaturePlace =
  | {
      kind: 'wishling';
      /** It never leaves this stretch of ground. */
      roams: Stretch;
      /** Where it sleeps, if that is not the middle. Nobody wants to wake it up by reading something. */
      sleeps?: number;
    }
  | { kind: 'moth'; x: number; y: number }
  /** It strolls on this stretch of flat ground, and slides along it. */
  | { kind: 'skater'; roams: Stretch }
  /** It lives in one of the pools, by the number in the layout. */
  | { kind: 'leaper'; pool: number }
  /** The same, but this one lives in the sea. */
  | { kind: 'leaper'; x: number }
  /** It sits on this stretch until a storm rolls it along. */
  | { kind: 'tumbler'; roams: Stretch }
  /** It floats up and down in the water, this far from the middle of its way. */
  | { kind: 'lantern'; x: number; y: number; range: number }
  /** It lives in a hole in the rock, which opens to the left (-1) or to the right (1). */
  | { kind: 'eel'; x: number; y: number; facing: -1 | 1 }
  /** A friendly giant. It walks up and down on this stretch, and its hat gives shade. */
  | { kind: 'parasol'; roams: Stretch };

export type CreatureKind = CreaturePlace['kind'];

/** An imagined wall that blocks the way. Reality View lets you walk through it. */
export interface PhantomWall {
  /** Its left side. */
  x: number;
  width: number;
  height: number;
  /** Height of its foot, if it does not stand on the ground. */
  foot?: number;
}

/** A stretch where the wind pushes. */
export interface WindZone extends Stretch {
  /** Speed of the strongest gust. Below zero blows to the left. */
  push: number;
  /** Only from this height upward, such as on top of a hill. */
  above?: number;
  /** Only from this height downward. */
  below?: number;
}

/** A column of rising air. Whoever jumps into it is carried up. */
export interface Updraft {
  /** The middle of it. */
  x: number;
  width: number;
  /** Height at which it is used up. You float there. */
  top: number;
  /** True if it comes out of a chimney that only blows while the volcano is awake. */
  isHot?: boolean;
}

/** A strong gust that comes again and again. It always blows to the right. */
export interface StormPlan extends RhythmPlan {
  /** How fast it carries you through the air. */
  push: number;
  /** Here stand wind socks. They rise when the next gust is on its way. */
  socks: readonly number[];
}

/** A storm that blows long lines of glass through the sky, always to the right. */
export interface GlassPlan extends RhythmPlan {
  /** How fast it carries away everybody who is not behind something. */
  push: number;
}

export interface FlarePlan extends RhythmPlan {
  /**
   * Where the light comes from. The number says how many pixels the light
   * falls while it moves one pixel to the side. Small numbers are a low star.
   */
  from: 'left' | 'right';
  slope: number;
}

/** A natural fountain that throws you high into the air. */
export interface GeyserPlan {
  x: number;
  /** How high it throws you, in pixels above the ground. */
  height: number;
  /** Seconds until it bubbles for the first time, and between two times. */
  first: number;
  every: number;
}

/** A wall of something bad that comes from the left while you run away to the right. */
export interface ChasePlan {
  with: 'frost' | 'ash' | 'squall';
  /** How far to the left of the machine it begins. */
  head: number;
  /** How fast it comes, if you are not very close or very far away. */
  speed: number;
}

/** A huge sail in the sky, whose shadow moves to the goal. Everywhere else, a giant flare burns. */
export interface SailPlan {
  /** Of the shadow. */
  width: number;
  /** How fast it moves, if you walk in the middle of it. */
  speed: number;
}

/**
 * An ice floe that drifts between two places. All floes start at the same time,
 * and they rest at the same time.
 */
export interface FloePlan {
  /** Height of its top. */
  y: number;
  width: number;
  /** Its left side at the two places where it rests. */
  stops: readonly [number, number];
}

/** What a guardian can do. Every move ends in a moment of rest. */
export type GuardianMove =
  /** Jumps to you. The landing sends waves along the ground. */
  | 'slam'
  /** Digs itself in and comes up below you. */
  | 'dive'
  /** Roars, until rocks fall from the sky. */
  | 'rain'
  /** Runs through its whole place with its head down. */
  | 'charge'
  /** Glides through its whole place in the air. It is high in one part of it, and low in the other. */
  | 'swoop'
  /** Flies to one side, waits until it is as high as you are, and shoots through the sky. */
  | 'dash';

/** The big creature of a star system. It has to be calmed down, never beaten. */
export interface GuardianPlan {
  look: 'turtle' | 'worm' | 'ray' | 'ram' | 'eel';
  /** For its name tag in Reality View. */
  name: string;
  /** It never leaves this stretch of flat ground. */
  arena: Stretch;
  /** Where it sleeps. */
  home: number;
  /** The height where it rests, if it lives in a sky without ground. */
  floats?: number;
  /** What it does before it is dizzy. After every round it needs one pulse. */
  rounds: readonly (readonly GuardianMove[])[];
}

/** Machines that a mission needs. */
export type MachineLook =
  | 'weather-station'
  | 'antenna'
  | 'telescope'
  | 'pump'
  | 'windmill'
  | 'lighthouse'
  | 'sunshade'
  | 'bell-tower'
  | 'seismograph'
  | 'wind-meter';

/** Things to find and pick up. */
/** Work with the wrench, pull a heavy lever or turn something, or read it with the scanner. */
export type HandsOn = 'repair' | 'pull' | 'read';

export type ItemLook = 'power-cell' | 'mirror' | 'cooling-cell' | 'blade' | 'lamp' | 'foil' | 'bell' | 'horn' | 'cup';

/**
 * How the things of one errand want to be found. Every planet has its own way, so that
 * no two errands feel the same. Without one of these, they simply lie there.
 */
export type ItemWay =
  /** They stay where they are. Somebody has to hold the key next to them. */
  | { is: 'turned'; seconds: number; hint: string }
  /** The wind blows each of them back and forth between its spot and this one. */
  | { is: 'blown'; to: readonly Spot[]; restSeconds: number; flySeconds: number }
  /** They are found one after the other, and a small light swims ahead to show the way. */
  | { is: 'guided' }
  /** They are folded up. Only a pulse opens them. */
  | { is: 'folded'; hint: string }
  /** As soon as somebody has the first one, there is only this much time to use them. */
  | { is: 'melting'; seconds: number }
  /** They hang up high. Somebody has to jump against them from below. */
  | { is: 'hanging'; height: number; hint: string }
  /** Nobody can see them before they are this close. But they can be heard. */
  | { is: 'hidden'; seenFrom: number; heardFrom: number }
  /** They fly in circles around their spot. */
  | { is: 'circling'; width: number; height: number; seconds: number };

/** One thing to do. The next one starts when it is done. */
export type MissionStep = {
  /** Short, because it is always on the screen. */
  text: string;
  /** Said by the ship when the step begins. */
  radio?: string;
  /** Before this step begins, Lima says this. Until she is done, nothing else happens. */
  hears?: readonly string[];
} & (
  | {
      do: 'use';
      look: MachineLook;
      at: Spot;
      /** How long the key must be held. */
      seconds: number;
      /** What the key does here, such as "Hold to repair". */
      hint: string;
      /** What the hands do with it. They repair it if this is left out. */
      hands?: HandsOn;
    }
  | { do: 'collect'; look: ItemLook; spots: readonly Spot[]; way?: ItemWay }
  | {
      do: 'reach';
      /** What to write next to the arrow that points there. */
      place: string;
      x: number;
      /** Only if the goal is above the ground. */
      y?: number;
      /** If set, there is only this much time. */
      within?: number;
      /** Rocks fall here on the way. */
      skyfall?: readonly Stretch[];
      /** Lava rises from one height to another. Climb! */
      flood?: { from: number; to: number; seconds: number };
      /** A storm that does not stop. How fast it carries you through the air, to the right. */
      gale?: number;
      chase?: ChasePlan;
      sail?: SailPlan;
    }
  /** Calm down the guardian. */
  | { do: 'calm' }
);

export interface Mission {
  title: string;
  steps: readonly MissionStep[];
  /** Shards for finishing it. */
  reward: number;
  /** Whoever needs fewer seconds than this for all steps in one go gets a medal. */
  swift: number;
}

/** One line in the logbook about something that can hurt you here. */
export interface DangerNote {
  name: string;
  tag: Tag;
  text: string;
  /** Keys from the SOURCES list. Only imagined things may have none. */
  sources: readonly string[];
}

/** What the star map says before you travel. */
export interface Brief {
  /** What you will do here for the first time. */
  news: string;
  /** From 1 (a walk) to 5. */
  difficulty: 1 | 2 | 3 | 4 | 5;
}

export interface Adventure {
  /**
   * Reality View costs no energy here, and both worlds help you: dream stones carry you in
   * the one, and golden paths in the other. So you switch as often as you like.
   */
  isLookFree?: true;
  brief: Brief;
  /** This has to be built in the workshop before anybody can go there. */
  needs?: { upgrade: UpgradeId; why: string };
  mission: Mission;
  shards: readonly ShardSpot[];
  creatures: readonly CreaturePlace[];
  /** The moths here are so strong that a dizzy one can carry you. */
  hasStrongMoths?: true;
  /** Imagined platforms. They hold you, but not while Reality View is on. */
  phantoms: readonly Ledge[];
  phantomWalls: readonly PhantomWall[];
  /** Thin platforms that crack under your boots, fall, and grow back. */
  brittle?: readonly Ledge[];
  geysers?: readonly GeyserPlan[];
  floes?: readonly FloePlan[];
  guardian?: GuardianPlan;
  /** Extra roofs of stone. Together with the hills they give shadow. */
  roofs: readonly Stretch[];
  winds: readonly WindZone[];
  updrafts?: readonly Updraft[];
  storm?: StormPlan;
  flares?: FlarePlan;
  /** A volcano that erupts again and again. Lava bombs fall everywhere, but never through a roof. */
  volcano?: RhythmPlan;
  glass?: GlassPlan;
  /** The suit gets hot this many times as fast as in calm mode. */
  heat?: number;
  /** Small stones fall here all day long. */
  drizzle?: readonly Stretch[];
  dangers: readonly DangerNote[];
}
