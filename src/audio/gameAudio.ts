/** Music and background sound of a place. They change with a slow crossfade. */
export type Ambience =
  | 'title'
  | 'space'
  | 'twilight'
  | 'ice'
  | 'lava'
  | 'ending'
  | 'finale'
  | 'silence';

/** What the player walks on. These are the same names as the terrain types. */
export type Ground = 'twilight' | 'ice' | 'lava';

/** Short sounds, played once. */
export type Sound =
  | 'click'
  | 'open'
  | 'close'
  | 'step'
  | 'jump'
  | 'land'
  | 'scan-done'
  | 'planet-complete'
  | 'reality-on'
  | 'reality-off'
  | 'suit-warning'
  | 'back-to-ship'
  | 'travel'
  | 'touchdown'
  | 'bump'
  | 'star-map-secret'
  | 'name-appears';

/** Sounds that keep going and follow a level between 0 and 1. */
export type Loop = 'scan' | 'thruster' | 'crystals' | 'geyser' | 'lava';

export interface SoundOptions {
  /** 0 to 1. For example how hard a landing was. */
  strength?: number;
  /** What is under our feet. Leave out to use the planet of the current ambience. */
  ground?: Ground;
}

/** Everything the game can ask of its sound. */
export interface GameAudio {
  /** Browsers only allow sound after the player has pressed or clicked something. */
  unlock(): void;
  /** The volume from the settings, 0 to 1. At 0 the sound is really switched off. */
  setVolume(volume: number): void;
  /**
   * Asking for the ambience that is already playing changes nothing. A new one
   * starts clean: all loops at 0, Reality View off and the ambience level at 1.
   */
  setAmbience(name: Ambience, fadeSeconds?: number): void;
  /**
   * The share of things found on this planet, from 0 to 1. Every discovery adds
   * another voice to the music. Only the planets listen to this.
   */
  setDiscoveries(share: number): void;
  play(sound: Sound, options?: SoundOptions): void;
  /** Call as often as you like. Zero fades the loop out. */
  setLoop(loop: Loop, level: number): void;
  /** Makes the ambience thin and far away while Reality View is on. */
  setRealityView(on: boolean): void;
  /**
   * Fades the current ambience to a part of its normal loudness, for example
   * setAmbienceLevel(0.03, 60) for the last minute of the game. It keeps
   * playing softly, and short sounds stay as loud as they are.
   */
  setAmbienceLevel(level: number, fadeSeconds?: number): void;
}
