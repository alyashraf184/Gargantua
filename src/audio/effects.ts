import { RECIPES, type Moment } from './effectRecipes';
import type { Sound } from './gameAudio';
import { between } from './noteMath';
import type { Studio } from './studio';
import { glide, Voice, type Outlets, type Placement } from './voice';

/** How loud each sound is. Change the balance between sounds here. */
const LOUDNESS: Readonly<Record<Sound, number>> = {
  click: 1.1,
  hover: 0.64,
  toggle: 0.4,
  page: 0.7,
  shutter: 0.55,
  tap: 0.5,
  hatch: 0.55,
  rustle: 0.38,
  flutter: 0.42,
  squeak: 0.3,
  hop: 0.95,
  kettle: 0.62,
  'give-back': 0.5,
  built: 0.42,
  open: 0.26,
  close: 0.26,
  step: 0.8,
  jump: 0.95,
  land: 0.53,
  'scan-done': 0.43,
  'planet-complete': 0.53,
  'reality-on': 0.83,
  'reality-off': 0.88,
  'suit-warning': 0.43,
  'back-to-ship': 0.47,
  'warp-charge': 0.42,
  'warp-jump': 0.5,
  'warp-pass': 0.4,
  'warp-exit': 0.46,
  touchdown: 0.48,
  bump: 0.49,
  'star-map-secret': 0.13,
  orbit: 0.36,
  'name-appears': 0.33,
  'limas-song': 0.5,
  'lima-speaks': 1,
  stone: 0.5,
  hurt: 1.1,
  down: 0.42,
  pulse: 0.8,
  stun: 0.5,
  'too-tired': 0.64,
  shard: 0.47,
  'wishling-wakes': 0.5,
  'wishling-warning': 0.6,
  'wishling-burst': 0.6,
  seeds: 0.5,
  'moth-warning': 0.63,
  'skater-warning': 0.82,
  'leaper-warning': 0.46,
  'tumbler-warning': 0.5,
  'eel-warning': 0.5,
  'frost-warning': 0.88,
  splash: 0.5,
  stroke: 0.4,
  breath: 0.75,
  lighthouse: 0.45,
  'gust-warning': 0.65,
  'glass-warning': 0.95,
  'glass-storm': 0.7,
  'glass-flies': 0.75,
  gust: 0.36,
  'comet-warning': 0.56,
  'near-miss': 0.5,
  gate: 0.42,
  'jelly-happy': 0.4,
  crack: 0.9,
  break: 0.7,
  'geyser-bubbles': 0.45,
  'geyser-spray': 0.75,
  lift: 0.44,
  'guardian-wakes': 0.34,
  'guardian-warning': 0.45,
  'guardian-roars': 0.5,
  'guardian-calmer': 0.65,
  'guardian-calm': 0.39,
  swoosh: 1,
  siren: 0.46,
  flare: 0.34,
  rumble: 0.4,
  eruption: 0.36,
  impact: 0.47,
  item: 0.45,
  radio: 0.7,
  'mission-step': 0.45,
  'mission-done': 0.5,
  'deep-hum': 0.19,
  'ship-passes': 0.27,
  'her-light': 0.82,
  'light-out': 1.5,
  rush: 0.72,
  'title-drop': 0.5,
};

/**
 * Sounds that come again and again are a bit higher or lower every time, by up to this
 * many cents. A hundred cents are the step from one piano key to the next.
 */
const VARIETY: Readonly<Partial<Record<Sound, number>>> = {
  pulse: 110,
  stun: 70,
  'too-tired': 60,
  item: 14,
  shard: 8,
  radio: 60,
  'lima-speaks': 25,
  hurt: 60,
  swoosh: 150,
  'wishling-wakes': 160,
  'wishling-warning': 90,
  'moth-warning': 90,
};
/** How far to the side something can sound, and how quiet something far away gets. */
const WIDEST_SIDE = 0.75;
const FARTHEST_LOUDNESS = 0.3;

/** Where a sound comes from, seen from the explorer. */
interface Spot {
  /** From -1 (left) to 1 (right). */
  side: number;
  /** 1 is right here, and 0 is far away. */
  nearness: number;
}
const RIGHT_HERE: Spot = { side: 0, nearness: 1 };

/** The same sound twice at the same moment is only louder, not better. */
const SHORTEST_GAP = 0.05;
/** A sound that is no longer wanted fades away in this time. */
const HUSH_SECONDS = 0.7;

/** Plays the short sounds. */
export class EffectPlayer {
  private readonly lastPlayed = new Map<Sound, number>();
  /** The latest voices of every sound, to be able to fade them early. */
  private readonly voices = new Map<Sound, Voice[]>();

  constructor(
    private readonly studio: Studio,
    private readonly outlets: Outlets,
  ) {}

  play(sound: Sound, moment: Moment, { side, nearness }: Spot = RIGHT_HERE): void {
    const now = this.studio.context.currentTime;
    if (now - (this.lastPlayed.get(sound) ?? -Infinity) < SHORTEST_GAP) return;
    this.lastPlayed.set(sound, now);
    const voices: Voice[] = [];
    const variety = VARIETY[sound] ?? 0;
    const pitch = 2 ** (between(-variety, variety) / 1200);
    const gain = LOUDNESS[sound] * (FARTHEST_LOUDNESS + (1 - FARTHEST_LOUDNESS) * nearness);
    const begin = (placement?: Placement): Voice => {
      const pan = Math.max(-1, Math.min(1, (placement?.pan ?? 0) + side * WIDEST_SIDE));
      const voice = new Voice(this.studio, this.outlets, { ...placement, pan, pitch, gain });
      voices.push(voice);
      return voice;
    };
    RECIPES[sound](begin, moment);
    this.voices.set(sound, voices);
  }

  hush(sound: Sound): void {
    const now = this.studio.context.currentTime;
    for (const voice of this.voices.get(sound) ?? []) {
      glide(voice.output.gain, 0, now, HUSH_SECONDS);
      voice.stop(now + HUSH_SECONDS * 2);
    }
    this.voices.delete(sound);
  }
}
