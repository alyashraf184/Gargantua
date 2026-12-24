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

/** What the music knows about the player. All of it opens or closes extra voices. */
export interface Mood {
  /** The share of things found on this planet, from 0 to 1. */
  discoveries: number;
  /** The share of the stones here that sing, from 0 to 1. */
  stones: number;
  /** True while the player just sits and listens. */
  isResting: boolean;
  /** 0 standing still, 1 walking. Some players of the orchestra walk along. */
  pace: number;
  /**
   * How close the next undiscovered thing is, from 0 to 1. You can already
   * hear a little of the voice that it will bring.
   */
  hint: number;
}

/** Before anybody has set foot on a planet. */
export const NO_MOOD: Mood = { discoveries: 0, stones: 0, isResting: false, pace: 0, hint: 0 };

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
  /** Lets the music follow the player. Only the planets listen to this. */
  setMood(mood: Mood): void;
  /**
   * A stone sings. Its note always fits the chord the music is playing.
   * @param voice the number of the stone. Each one has its own place in the chord.
   * @param isChorus true when it is the last one, and all of them answer
   */
  singStone(voice: number, isChorus: boolean): void;
  /** How strongly the wind blows, from 0 to 1. Call as often as you like. */
  setWind(gust: number): void;
  play(sound: Sound, options?: SoundOptions): void;
  /** Lets a short sound that is still playing fade away early. */
  hush(sound: Sound): void;
  /** The great moment of the finale. The music jumps there with the next bar. */
  arrive(): void;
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
