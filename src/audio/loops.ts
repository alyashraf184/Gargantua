import type { Loop } from './gameAudio';
import { HappeningTimer, type Happening } from './happening';
import { bubble } from './instruments';
import { between, frequencyOf, shiftByCents, type Note } from './noteMath';
import type { Studio } from './studio';
import { glide, Voice, type Outlets, type Placement } from './voice';

/** How loud each loop is at level 1. */
const LOUDNESS: Readonly<Record<Loop, number>> = {
  scan: 0.23,
  thruster: 0.56,
  crystals: 0.32,
  geyser: 0.72,
  lava: 0.42,
  avalanche: 0.5,
  glide: 0.3,
};

/** How quickly a loop follows its level, in seconds. */
const FOLLOW_SECONDS = 0.14;
/** A silent loop is kept this long in case it is needed again. */
const KEEP_SECONDS = 3;

interface LoopRecipe {
  placement?: Placement;
  /**
   * Builds the endless sound. The function it returns is called when the level
   * changes and can move more than loudness, for example the pitch.
   */
  build(voice: Voice): (level: number, at: number, seconds: number) => void;
  /** Extra sounds at random times. They are heard through the loop. */
  sprinkle?: { every: Happening['every']; play(voice: Voice): void };
}

const nothingMore = (): void => {};

/** The hum of the scan starts here and climbs seven piano keys. */
const SCAN_LOW = frequencyOf('D4');
const SCAN_HIGH = frequencyOf('A4');

const RECIPES: Readonly<Record<Loop, LoopRecipe>> = {
  scan: {
    placement: { dry: 0.8, wet: 0.35 },
    build: (voice) => {
      const muffle = voice.filter({ type: 'lowpass', frequency: 500 });
      // The second number is how high above the hum this tone lies: the same,
      // almost the same, a fifth higher, and an octave lower.
      const tones = [
        [0.45, 1],
        [0.4, 1.004],
        [0.16, 1.5],
        [0.3, 0.5],
      ].map(([gain, ratio]) => ({
        ratio,
        part: voice.tone({ type: 'triangle', frequency: SCAN_LOW * ratio, gain, into: muffle }),
      }));
      return (level, at, seconds) => {
        const pitch = SCAN_LOW * (SCAN_HIGH / SCAN_LOW) ** level;
        for (const { ratio, part } of tones) glide(part.pitch, pitch * ratio, at, seconds);
        glide(muffle.frequency, 500 + 1500 * level, at, seconds);
      };
    },
  },

  thruster: {
    build: (voice) => {
      const burn = voice.hiss({
        color: 'pink',
        filter: { type: 'lowpass', frequency: 500 },
        gain: 0.9,
      });
      voice.hiss({ color: 'brown', filter: { type: 'lowpass', frequency: 110 }, gain: 1 });
      const flutter = voice.hiss({
        color: 'pink',
        filter: { type: 'bandpass', frequency: 240, q: 1.5 },
        gain: 0.6,
      });
      voice.sway(flutter.loudness, 0.35, 0.13);
      return (level, at, seconds) => glide(burn.pitch, 350 + 550 * level, at, seconds);
    },
  },

  crystals: {
    placement: { dry: 0.6, wet: 0.7 },
    build: (voice) => {
      const chord: Note[] = ['D5', 'A5', 'C#6', 'E6', 'F#6'];
      for (const note of chord) {
        // Like fingers on wet glass: every tone swells and fades by itself.
        for (const cents of [-3, 3]) {
          const frequency = shiftByCents(frequencyOf(note), cents);
          const tone = voice.tone({ frequency, gain: 0.1 });
          voice.sway(tone.loudness, 0.08, between(3, 8));
        }
      }
      return nothingMore;
    },
  },

  geyser: {
    placement: { dry: 0.9, wet: 0.25 },
    build: (voice) => {
      const spray = voice.hiss({
        color: 'white',
        filter: { type: 'bandpass', frequency: 2300, q: 0.7 },
        gain: 0.6,
      });
      voice.sway(spray.pitch, 600, 1.7);
      voice.sway(spray.loudness, 0.2, 0.9);
      const breath = voice.hiss({
        color: 'pink',
        filter: { type: 'bandpass', frequency: 620, q: 0.8 },
        gain: 0.6,
      });
      voice.sway(breath.loudness, 0.25, 2.3);
      return nothingMore;
    },
  },

  lava: {
    placement: { dry: 1, wet: 0.12 },
    build: (voice) => {
      const simmer = voice.hiss({
        color: 'brown',
        filter: { type: 'lowpass', frequency: 240 },
        gain: 0.7,
      });
      voice.sway(simmer.loudness, 0.3, 1.9);
      return nothingMore;
    },
    sprinkle: {
      every: [0.06, 0.4],
      play: (voice) => bubble(voice, { frequency: between(95, 300), gain: between(0.3, 1) }),
    },
  },

  /** Carried by light: only air and a bit of glitter, so it fits every chord. */
  glide: {
    placement: { dry: 0.7, wet: 0.6 },
    build: (voice) => {
      const air = voice.hiss({ color: 'pink', filter: { type: 'bandpass', frequency: 760, q: 0.9 }, gain: 0.8 });
      voice.sway(air.loudness, 0.3, 0.17);
      voice.sway(air.pitch, 170, 0.11);
      const glitter = voice.hiss({ color: 'white', filter: { type: 'bandpass', frequency: 6400, q: 5 }, gain: 0.2 });
      voice.sway(glitter.loudness, 0.14, 0.43);
      return (level, at, seconds) => glide(air.pitch, 620 + 420 * level, at, seconds);
    },
  },

  /** A wall that grows toward you: it rolls, and small pieces of it burst. */
  avalanche: {
    placement: { dry: 1, wet: 0.2 },
    build: (voice) => {
      const roll = voice.hiss({ color: 'brown', filter: { type: 'lowpass', frequency: 210 }, gain: 0.9 });
      voice.sway(roll.loudness, 0.25, 0.7);
      const grind = voice.hiss({
        color: 'pink',
        filter: { type: 'bandpass', frequency: 520, q: 0.8 },
        gain: 0.4,
      });
      voice.sway(grind.loudness, 0.18, 0.31);
      return (level, at, seconds) => glide(grind.pitch, 380 + 620 * level, at, seconds);
    },
    sprinkle: {
      every: [0.04, 0.22],
      play: (voice) =>
        voice.hiss({
          color: 'white',
          filter: { type: 'bandpass', frequency: between(1600, 4200), q: 3 },
          gain: between(0.3, 1.1),
          envelope: { attack: 0.002, release: between(0.03, 0.09) },
        }),
    },
  },
};

/** One loop that exists right now. */
class PlayingLoop {
  private readonly voice: Voice;
  private readonly follow: ReturnType<LoopRecipe['build']>;
  private readonly timer: HappeningTimer | null = null;
  private level = 0;
  private silentSince: number;

  constructor(
    private readonly studio: Studio,
    outlets: Outlets,
    private readonly loop: Loop,
  ) {
    const { placement, build, sprinkle } = RECIPES[loop];
    this.silentSince = studio.context.currentTime;
    this.voice = new Voice(studio, outlets, { ...placement, gain: 0 });
    this.follow = build(this.voice);
    if (!sprinkle) return;
    // Everything extra goes through the loop itself, so it fades with it.
    const { output } = this.voice;
    // The loop is mono and the extras are stereo. The browser would switch it over
    // when the first one arrives, and that makes everything 40% louder in an
    // instant: a click. "explicit" keeps it at two channels from the start.
    output.channelCountMode = 'explicit';
    const through = { dry: output, reverb: output, echo: output };
    const play = (at: number): void => {
      if (this.level === 0) return;
      sprinkle.play(new Voice(studio, through, { at, pan: between(-0.6, 0.6) }));
    };
    this.timer = new HappeningTimer({ every: sprinkle.every, play }, this.silentSince);
  }

  setLevel(level: number): void {
    if (level === this.level) return;
    const now = this.studio.context.currentTime;
    glide(this.voice.output.gain, LOUDNESS[this.loop] * level, now, FOLLOW_SECONDS);
    // Coming from silence it starts at the right pitch, without sliding there.
    if (level > 0) this.follow(level, now, this.level === 0 ? 0 : FOLLOW_SECONDS);
    else this.silentSince = now;
    this.level = level;
  }

  /** Returns true when the loop has been silent for a while and was taken apart. */
  tick(now: number): boolean {
    this.timer?.tick(now);
    if (this.level > 0 || now - this.silentSince < KEEP_SECONDS) return false;
    this.voice.stop(now);
    return true;
  }
}

/** Plays the sounds that keep going, like the thruster while you hold the key. */
export class LoopPlayer {
  private readonly playing = new Map<Loop, PlayingLoop>();

  constructor(
    private readonly studio: Studio,
    private readonly outlets: Outlets,
  ) {}

  setLevel(loop: Loop, level: number): void {
    let playing = this.playing.get(loop);
    if (!playing) {
      if (level === 0) return;
      playing = new PlayingLoop(this.studio, this.outlets, loop);
      this.playing.set(loop, playing);
    }
    playing.setLevel(level);
  }

  tick(now: number): void {
    for (const [loop, playing] of this.playing) if (playing.tick(now)) this.playing.delete(loop);
  }
}
