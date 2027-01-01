import { EffectPlayer } from '../src/audio/effects';
import { NO_MOOD, type AdventureSound, type Loop } from '../src/audio/gameAudio';
import { LoopPlayer } from '../src/audio/loops';
import { Mixer } from '../src/audio/mixer';
import { Concert } from '../src/audio/music/concert';
import { PLAIN_LADDER } from '../src/audio/music/ladder';
import type { Orchestra } from '../src/audio/music/orchestra';
import { makeStudio } from '../src/audio/studio';
import { ALL_NOTES } from '../src/data/song';
import type { World } from './run';
import { DREAM_SONG, TRUE_SONG } from './song';

/** So quick that the ear hears it with the flip, but slow enough not to click. */
const FLIP_SECONDS = 0.03;
/** Both versions should sound equally loud. */
const LOUDNESS: Readonly<Record<World, number>> = { dream: 0.44, truth: 0.31 };
/** You hear these a lot, so they should be softer than in the big game. 1 is as loud as there. */
const SOFTER: Readonly<Partial<Record<Short, number>>> = { hurt: 0.35, break: 0.45, bounce: 0.6, lift: 0.4 };

type Short = AdventureSound | 'jump' | 'land';

interface Version {
  song: Concert;
  gates: readonly GainNode[];
}

/** Two versions of one song that always play at the same time, and all the short sounds. */
export class FlipSound {
  private readonly mixer: Mixer;
  private readonly effects: EffectPlayer;
  private readonly loops: LoopPlayer;
  private readonly versions: Readonly<Record<World, Version>>;

  constructor(
    private readonly context: BaseAudioContext,
    private readonly orchestra: Orchestra,
  ) {
    const studio = makeStudio(context);
    this.mixer = new Mixer(context);
    this.mixer.setBalance(1, 1);
    orchestra.orderHall(context.sampleRate, (hall) => this.mixer.openHall(hall));
    this.effects = new EffectPlayer(studio, this.mixer.effects);
    this.loops = new LoopPlayer(studio, this.mixer.effects);
    const version = (world: World): Version => {
      const gate = (outlet: AudioNode): GainNode => {
        const gain = new GainNode(context, { gain: world === 'dream' ? 1 : 0 });
        gain.connect(outlet);
        return gain;
      };
      const [dry, hall] = [gate(this.mixer.music.dry), gate(this.mixer.music.reverb)];
      const piece = world === 'dream' ? DREAM_SONG : TRUE_SONG;
      return { song: new Concert(studio, orchestra, { dry, hall }, piece, 0, LOUDNESS[world], NO_MOOD, 1.2), gates: [dry, hall] };
    };
    this.versions = { dream: version('dream'), truth: version('truth') };
  }

  static prepare(orchestra: Orchestra): void {
    for (const piece of [DREAM_SONG, TRUE_SONG]) orchestra.prepare(piece);
  }

  /** Call this a few times per second. */
  tick(): void {
    const now = this.context.currentTime;
    this.loops.tick(now);
    // They have to begin in the same moment, so the first one waits for the second one.
    if (![DREAM_SONG, TRUE_SONG].every((piece) => this.orchestra.isReady(piece))) return;
    for (const { song } of Object.values(this.versions)) song.tick(now);
  }

  setVolume(volume: number): void {
    this.mixer.setVolume(volume);
  }

  /** @param world "both" is only for the very end */
  setWorld(world: World | 'both'): void {
    for (const [name, { gates }] of Object.entries(this.versions)) {
      const isOpen = world === 'both' || world === name;
      for (const { gain } of gates) gain.setTargetAtTime(isOpen ? (world === 'both' ? 0.75 : 1) : 0, this.context.currentTime, FLIP_SECONDS);
    }
  }

  /** The further you get, the more of the orchestra plays along. */
  setProgress(share: number): void {
    for (const { song } of Object.values(this.versions)) song.setMood({ ...NO_MOOD, discoveries: Math.round(share * 5) / 5, pace: 1 });
  }

  play(sound: Short, strength = 0.5): void {
    const ladder = this.versions.dream.song.ladder() ?? PLAIN_LADDER;
    this.effects.play(sound, { strength, ground: 'ice', ladder, notes: ALL_NOTES }, { side: 0, nearness: SOFTER[sound] ?? 1 });
  }

  setLoop(loop: Loop, level: number): void {
    this.loops.setLevel(loop, level);
  }
}
