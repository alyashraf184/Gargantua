/**
 * The shapes of our data. TypeScript checks every planet against these, so a
 * missing tag or a typo is an error in the editor and not a surprise in the game.
 */

/** How sure we are about something. This is the heart of the game. */
export type Tag =
  /** Observed, or calculated directly from observations. */
  | 'measured'
  /** Supported or being tested by scientists, but not confirmed. */
  | 'theory'
  /** Invented for this game. */
  | 'imagined';

export interface Source {
  name: string;
  url: string;
}

/** A real number together with the place it came from. */
export interface SourcedNumber {
  value: number;
  /** A key from the SOURCES list. */
  source: string;
}

/** A corner of the landscape. x grows to the right, y grows downward. */
export type Corner = readonly [x: number, y: number];

/** A thin platform. You can jump up through it and land on top. */
export interface Ledge {
  /** Left end. */
  x: number;
  y: number;
  width: number;
  /** How much higher the right end is than the left end. Leave out if flat. */
  rise?: number;
}

/** A stretch of land between two x positions. */
export interface Stretch {
  from: number;
  to: number;
}

/** A pool of something you should not stand in, such as lava. */
export interface Pool extends Stretch {
  /** Height of the liquid's surface. */
  y: number;
}

/** A tall stone that wakes up and sings when somebody touches it. */
export interface SingingStone {
  /** Middle of its foot. It stands on the ground, behind the path. */
  x: number;
  width: number;
  height: number;
  /** How far the top leans to the right. Below zero is left. */
  lean: number;
}

/** Something the explorer thinks at a certain place. Feelings, never facts. */
export interface Thought {
  from: number;
  to: number;
  /** Only when standing at least this high up. */
  above?: number;
  text: string;
}

export interface Layout {
  /** World size. The screen shows 1280 x 720 of it at a time. */
  width: number;
  height: number;
  /** "rolling" rounds the hills between corners. "angular" keeps straight ramps. */
  ground: 'rolling' | 'angular';
  /** The ground from left to right. Two corners with the same x make a cliff. */
  corners: readonly Corner[];
  ledges: readonly Ledge[];
  /** Where the ship stands. The ground here must be flat. */
  shipX: number;
  /** Where the suit slowly gets uncomfortable. */
  harsh: readonly Stretch[];
  /** Shade or cover inside harsh stretches, where the suit recovers. */
  shelters: readonly Stretch[];
  pools: readonly Pool[];
  stones: readonly SingingStone[];
}

/** The pictures the game knows how to draw for a scan target. */
export type TargetLook =
  | 'star'
  | 'footprints'
  | 'sunset'
  | 'air-sampler'
  | 'crystals'
  | 'jump-arc'
  | 'neighbors'
  | 'orbit-rhythm'
  | 'frozen-ground'
  | 'geyser'
  | 'orbit-clock'
  | 'boot-cracks'
  | 'lava-sea'
  | 'haze'
  | 'glass-spires';

export interface ScanTarget {
  /** Must be different from every other id in the game. Saves store this. */
  id: string;
  title: string;
  tag: Tag;
  /** Two or three plain sentences, one per line. */
  story: readonly string[];
  /** One comparison with everyday life. */
  compare: string;
  /** Keys from the SOURCES list. Only imagined things may have none. */
  sources: readonly string[];
  /** Easy ones are next to the path. The others need some exploring. */
  find: 'easy' | 'explore';
  /** A gentle hint, shown in the logbook until it is found. */
  clue: string;
  look: TargetLook;
  /** Where the player stands to scan it. */
  x: number;
  /** Height of that spot. Leave out if it is on the ground. */
  y?: number;
}

/** What wears the suit down on this planet. */
export interface Hazard {
  kind: 'cold' | 'heat';
  /** Seconds in a harsh stretch before a full suit meter is empty. */
  drainSeconds: number;
  /** Seconds in a safe place before an empty meter is full again. */
  refillSeconds: number;
}

export interface Temperature extends SourcedNumber {
  /**
   * "equilibrium" is an estimate from starlight alone that ignores any air.
   * "dayside" was seen by a telescope, on the side that faces the star.
   */
  kind: 'equilibrium' | 'dayside';
  /** One or two sentences about how far to trust it, shown in the logbook. */
  note: string;
}

export interface Planet {
  id: string;
  name: string;
  nickname: string;
  /** Key from the SYSTEMS list. */
  system: string;
  /** 1 is the planet we suggest visiting first. */
  visitOrder: number;
  /** One or two sentences for the star map. */
  intro: string;

  massEarths: SourcedNumber;
  radiusEarths: SourcedNumber;
  yearDays: SourcedNumber;
  /** Distance from its star. 1 AU is the distance from the Earth to the Sun. */
  orbitAu: SourcedNumber;
  temperature: Temperature;

  /** Which art, sound and grip the surface uses. */
  terrain: 'twilight' | 'ice' | 'lava';
  hazard: Hazard;
  layout: Layout;
  targets: readonly ScanTarget[];
  thoughts: readonly Thought[];
  /** What is still uncertain about the numbers, said openly in the logbook. */
  notes: readonly string[];
  /** What we drew differently from real life, also in the logbook. */
  artNotes: readonly string[];
  /** Keys for the facts used in the notes above. */
  noteSources: readonly string[];
}

export interface Sibling {
  name: string;
  orbitAu: number;
  radiusEarths: number;
}

export interface StarSystem {
  id: string;
  name: string;
  starTemperatureK: SourcedNumber;
  /** Compared with the Sun. */
  starRadiusSuns: SourcedNumber;
  distanceLightYears: SourcedNumber;
  /** The planets we draw around this star, including ones you cannot visit. */
  planets: readonly Sibling[];
  /** Key for the orbits and sizes of those planets. */
  planetsSource: string;
  /** Where it sits on the star map. */
  map: { x: number; y: number };
}
