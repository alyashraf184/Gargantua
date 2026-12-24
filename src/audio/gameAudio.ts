/** Background sound of a place. It changes with a slow crossfade. */
export type Ambience = 'title' | 'space' | 'twilight' | 'ice' | 'lava' | 'ending' | 'silence';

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
}

/** Everything the game can ask of its sound. */
export interface GameAudio {
  /** Browsers only allow sound after the player has pressed or clicked something. */
  unlock(): void;
  setVolume(volume: number): void;
  setAmbience(name: Ambience, fadeSeconds?: number): void;
  play(sound: Sound, options?: SoundOptions): void;
  /** Call as often as you like. Zero fades the loop out. */
  setLoop(loop: Loop, level: number): void;
  /** Makes the ambience thin and far away while Reality View is on. */
  setRealityView(on: boolean): void;
  /** Turns all ambience down without touching the volume setting. 1 is normal. */
  setAmbienceLevel(level: number, fadeSeconds?: number): void;
}

/** Does nothing. Used until the real sound is ready. */
export class SilentAudio implements GameAudio {
  unlock(): void {}
  setVolume(): void {}
  setAmbience(): void {}
  play(): void {}
  setLoop(): void {}
  setRealityView(): void {}
  setAmbienceLevel(): void {}
}
