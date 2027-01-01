import type { Planet } from '../data/types';

/** What the player walks on. Every kind of planet sounds different. */
export type Ground = Planet['terrain'];

/** Music and background sound of a place. They change with a slow crossfade. */
export type Ambience = Ground | 'title' | 'space' | 'flight' | 'ending' | 'reunion' | 'finale' | 'silence';

/** Short sounds that belong to danger, missions and treasure. */
export type AdventureSound =
  | 'hurt'
  | 'down'
  | 'pulse'
  | 'stun'
  | 'too-tired'
  | 'shard'
  | 'wishling-wakes'
  | 'wishling-warning'
  | 'wishling-burst'
  /** Many seeds fly up, or you catch one of them. The strength says how high it sounds. */
  | 'seeds'
  | 'moth-warning'
  | 'skater-warning'
  | 'leaper-warning'
  | 'tumbler-warning'
  | 'eel-warning'
  | 'frost-warning'
  | 'splash'
  | 'stroke'
  | 'breath'
  | 'lighthouse'
  | 'gust-warning'
  | 'gust'
  | 'glass-warning'
  | 'glass-storm'
  | 'glass-flies'
  | 'comet-warning'
  | 'near-miss'
  | 'gate'
  | 'jelly-happy'
  | 'crack'
  | 'break'
  | 'geyser-bubbles'
  | 'geyser-spray'
  | 'lift'
  | 'guardian-wakes'
  | 'guardian-warning'
  | 'guardian-roars'
  | 'guardian-calmer'
  | 'guardian-calm'
  | 'swoosh'
  | 'siren'
  | 'flare'
  | 'rumble'
  | 'eruption'
  | 'impact'
  | 'item'
  | 'radio'
  | 'mission-step'
  | 'mission-done';

/** The sounds of the opening, before there is any music. */
export type OpeningSound =
  | 'deep-hum'
  | 'ship-passes'
  /** One of her lights goes on. `notes` says which one. */
  | 'her-light'
  /** One of them goes out. The strength says how deep it sounds. */
  | 'light-out'
  | 'rush'
  | 'title-drop';

/** The flight to a planet: the engine charges, the jump, a sun that races past, and the stop. */
export type WarpSound = 'warp-charge' | 'warp-jump' | 'warp-pass' | 'warp-exit';

/** Short sounds, played once. */
export type Sound =
  | AdventureSound
  | OpeningSound
  | WarpSound
  | 'click'
  /** You pass a button. The strength says how high it sounds. */
  | 'hover'
  /** A switch goes on (strength 1) or off (0). */
  | 'toggle'
  /** A page is turned. */
  | 'page'
  /** Somebody takes a photo. */
  | 'shutter'
  /** A wrench on metal. */
  | 'tap'
  /** The hatch of the ship opens or closes. */
  | 'hatch'
  /** Something small brushes your legs. At strength 1 it is as stiff as glass, and at 0 it is soft grass. */
  | 'rustle'
  /** Small animals: many wings at once, somebody is surprised, or somebody hops along. */
  | 'flutter'
  | 'squeak'
  | 'hop'
  /** A lid, a bit of water, and a small flame: somebody makes tea. */
  | 'kettle'
  /** Something finds its place on a shelf. The strength says how high it sounds. */
  | 'give-back'
  /** Something was built in the workshop. */
  | 'built'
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
  | 'touchdown'
  | 'bump'
  | 'star-map-secret'
  /** The note of a planet. A long year sounds low, and a short one high. */
  | 'orbit'
  | 'name-appears'
  /** The song of the nine lights, with the notes that are known so far. */
  | 'limas-song'
  /** One word of hers. You read what she says, and hear only how it sounds. */
  | 'lima-speaks'
  /** Only for players without music. Otherwise, the orchestra answers. */
  | 'stone';

/** Sounds that keep going and follow a level between 0 and 1. */
export type Loop = 'glide' | 'scan' | 'thruster' | 'crystals' | 'geyser' | 'lava' | 'avalanche';

export interface SoundOptions {
  /** 0 to 1. For example how hard a landing was. */
  strength?: number;
  /** What is under our feet. Leave out to use the planet of the current ambience. */
  ground?: Ground;
  /** Where it comes from: -1 is far to the left, 0 is right here, and 1 is far to the right. */
  side?: number;
  /** 1 is right here, and 0 is almost too far away to hear. */
  nearness?: number;
  /** Only for the song: which of its notes to play, by number. */
  notes?: readonly number[];
  /** Only for a planet: how many days its year has. */
  year?: number;
}

/** What the music knows about the player. All of it opens or closes extra voices. */
export interface Mood {
  /** The share of things found on this planet, from 0 to 1. */
  discoveries: number;
  /** The share of the stones here that sing, from 0 to 1. */
  stones: number;
  /** True while the player just sits and listens. */
  isResting: boolean;
  /** True while something is after the player. */
  isInDanger: boolean;
  /** 0 standing still, 1 walking. Some players of the orchestra walk along. */
  pace: number;
  /**
   * How close the next undiscovered thing is, from 0 to 1. You can already
   * hear a little of the voice that it will bring.
   */
  hint: number;
}

/** Before anybody has set foot on a planet. */
export const NO_MOOD: Mood = {
  discoveries: 0,
  stones: 0,
  isResting: false,
  isInDanger: false,
  pace: 0,
  hint: 0,
};

/** Everything the game can ask of its sound. */
export interface GameAudio {
  /** Browsers only allow sound after the player has pressed or clicked something. */
  unlock(): void;
  /** The volume from the settings, 0 to 1. At 0 the sound is really switched off. */
  setVolume(volume: number): void;
  /** How loud the music and all other sounds are, compared with each other. 0 to 1. */
  setBalance(music: number, sounds: number): void;
  /**
   * Asking for the ambience that is already playing changes nothing. A new one
   * starts clean: all loops at 0, Reality View off, the ears out of the water,
   * not paused, and the ambience level at 1.
   */
  setAmbience(name: Ambience, fadeSeconds?: number): void;
  /** Lets the music follow the player. Only planets and flights listen to this. */
  setMood(mood: Mood): void;
  /**
   * A stone sings. Its note always fits the chord the music is playing.
   * @param voice the number of the stone. Each one has its own place in the chord.
   * @param isChorus true when it is the last one, and all of them answer
   */
  singStone(voice: number, isChorus: boolean): void;
  /**
   * Somebody drinks tea at a camp of Lima. The music of the planet waits, and her song plays instead.
   * @param isTogether true if she sits there, too. Then there are two players.
   */
  setTea(on: boolean, isTogether?: boolean): void;

  /** Somebody talks. The music steps back a little, so that every word can be heard. */
  setHush(on: boolean): void;

  /** How strongly the wind blows, from 0 to 1. Call as often as you like. */
  setWind(gust: number): void;
  play(sound: Sound, options?: SoundOptions): void;
  /** Lets a short sound that is still playing fade away early. */
  hush(sound: Sound): void;
  /** The great moment of a piece, if it has one. The music jumps there with the next bar. */
  arrive(): void;
  /** Call as often as you like. Zero fades the loop out. */
  setLoop(loop: Loop, level: number): void;
  /** Makes the ambience thin and far away while Reality View is on. */
  setRealityView(on: boolean): void;
  /** Muffles the ambience while the ears are under water. */
  setUnderWater(on: boolean): void;
  /** The world plays on quietly, as if behind a closed door. */
  setPaused(on: boolean): void;
  /**
   * Fades the current ambience to a part of its normal loudness, for example
   * setAmbienceLevel(0.03, 60) for the last minute of the game. It keeps
   * playing softly, and short sounds stay as loud as they are.
   */
  setAmbienceLevel(level: number, fadeSeconds?: number): void;
}
