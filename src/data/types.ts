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
  /**
   * Set for a piece of ice that swims on the water. A "calm" one is only there in
   * Calm mode. In the adventure, floes that drift take its place.
   */
  floe?: 'steady' | 'calm';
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

/** A solid block with air or water below it, such as the ice on top of an ocean. */
export interface Block {
  /** Left side, and height of the top. */
  x: number;
  y: number;
  width: number;
  height: number;
  /** In a sky without ground, things stand on this one, and the ship can land here. */
  isDeck?: true;
}

/**
 * A sky without any ground. The thick air carries everybody, as water does, but
 * much faster. Whatever stands somewhere needs a deck.
 */
export interface Sky {
  /** Higher up, the air is too thin to carry anybody. */
  top: number;
  /** Below this height it is so hot that the suit cannot take it for long. */
  hot: number;
  /** Nobody sinks deeper than this, because the air pushes back. */
  bottom: number;
}

/** A stream of bubbles that rises from the ground. In here, the suit can fill its tank. */
export interface Bubbles {
  /** The middle of it. */
  x: number;
  width: number;
  /** Height at which it ends: the surface, or the ice above it. */
  top: number;
}

/** Water that fills everything between the ground and its surface. */
export interface Sea {
  /** Height of the surface. */
  y: number;
  /** True if the water is so cold that not even the suit keeps you warm in it. */
  isIcy?: true;
  bubbles: readonly Bubbles[];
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
  /** Only when standing at least this high up, or this far down. */
  above?: number;
  below?: number;
  text: string;
}

/**
 * A curve that somebody has really measured. In Reality View it is a golden path, and it
 * carries you. The shapes are in logic/lightCurves.ts.
 */
export interface LightPath {
  /** The orbit of this planet, the dip in the light when it passes its star, or a flare. */
  shape: 'orbit' | 'transit' | 'flare';
  /** What its name tag says in Reality View. */
  name: string;
  /** Keys from the SOURCES list. */
  sources: readonly string[];
  /** The middle of an orbit, or the left end of a curve and the height of its quiet part. */
  x: number;
  y: number;
  width: number;
  /** How far a flare goes up, or a dip goes down. An orbit is as high as it is wide. */
  height: number;
  /** Set if nobody can get there without the dream stones of an adventure. */
  needsDream?: true;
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
  sea?: Sea;
  sky?: Sky;
  blocks?: readonly Block[];
  stones: readonly SingingStone[];
  lightPaths?: readonly LightPath[];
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
  | 'glass-spires'
  | 'scale'
  | 'wind-gauge'
  | 'air-frost'
  | 'star-bite'
  | 'kite-tree'
  | 'birthday-cake'
  | 'ice-pole'
  | 'water-balls'
  | 'warm-vents'
  | 'glow-garden'
  | 'sun-ring'
  | 'frying-pan'
  | 'torn-blanket'
  | 'easel'
  | 'giant-footprint'
  | 'dumbbell'
  | 'bulls-eye'
  | 'sponge'
  | 'frozen-wave'
  | 'stone-dough'
  | 'toy-volcano'
  | 'big-neighbor'
  | 'umbrella'
  | 'organ-pipes'
  | 'paint-pots'
  | 'weather-vane'
  | 'glass-chime'
  | 'rotten-egg'
  | 'sky-lanterns';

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
  /** "air" means that there is only the air in the tank, and only under water. */
  kind: 'cold' | 'heat' | 'air';
  /** Seconds in a harsh place before a full suit meter is empty. */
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

/** The big moments that only some skies have. See logic/skyShow.ts. */
export interface GrandSky {
  /** The view opens up while somebody stands here. */
  vistas: readonly Stretch[];
  /** Seconds until the first moment, and between two of them. Then it begins as soon as it is calm. */
  first: number;
  every: number;
  /** Planets that move across the star, one after the other. */
  crossing: readonly string[];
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
  terrain: 'twilight' | 'ice' | 'lava' | 'storm' | 'deep' | 'bare' | 'floes' | 'ash' | 'blue';
  /** There is probably no air here at all: no wind, and nothing that carries a sound. */
  isAirless?: true;
  hazard: Hazard;
  layout: Layout;
  grandSky?: GrandSky;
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
  /**
   * Where it sits on the star map. With `widest`, its orbits are drawn smaller,
   * so that the farthest one adds at most this many pixels.
   *
   * `angles` says where on their orbits the planets sit, by their letters: 0 is right,
   * and it goes clockwise, in degrees. If one of them is missing, the map looks for
   * good places by itself.
   */
  map: { x: number; y: number; widest?: number; angles?: Readonly<Record<string, number>> };
}
