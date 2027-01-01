import { ALL_NOTES } from '../data/song';
import { AmbiencePlayer } from './ambience';
import { EffectPlayer } from './effects';
import type { Ambience, Ground, Loop, Mood, Sound, SoundOptions } from './gameAudio';
import { LoopPlayer } from './loops';
import { Mixer } from './mixer';
import { PLAIN_LADDER } from './music/ladder';
import { MusicPlayer } from './music/musicPlayer';
import type { Orchestra } from './music/orchestra';
import { toUnit } from './noteMath';
import { hasNature } from './places';
import { makeStudio } from './studio';

const DEFAULT_STRENGTH = 0.5;

/** For a planet that nobody has told us about. */
const SOME_YEAR = 10;

/**
 * Everything we can hear, connected to one audio clock. The clock can also be a
 * silent one that runs faster than real time, which is how we measure the sound.
 */
export class SoundEngine {
  private readonly mixer: Mixer;
  private readonly ambience: AmbiencePlayer;
  private readonly music: MusicPlayer;
  private readonly effects: EffectPlayer;
  private readonly loops: LoopPlayer;
  private ground: Ground = 'twilight';
  private isMusicOn = true;

  constructor(
    private readonly context: BaseAudioContext,
    orchestra: Orchestra,
  ) {
    const studio = makeStudio(context);
    this.mixer = new Mixer(context);
    this.ambience = new AmbiencePlayer(studio, this.mixer.nature);
    this.music = new MusicPlayer(studio, orchestra, {
      dry: this.mixer.music.dry,
      hall: this.mixer.music.reverb,
    });
    orchestra.orderHall(context.sampleRate, (hall) => this.mixer.openHall(hall));
    this.effects = new EffectPlayer(studio, this.mixer.effects);
    this.loops = new LoopPlayer(studio, this.mixer.effects);
  }

  /** Call this a few times per second. It plays the next notes and cleans up. */
  tick(): void {
    const now = this.context.currentTime;
    this.ambience.tick(now);
    this.music.tick(now);
    this.loops.tick(now);
  }

  setVolume(volume: number): void {
    this.mixer.setVolume(volume);
  }

  setBalance(music: number, sounds: number): void {
    this.isMusicOn = music > 0;
    this.mixer.setBalance(music, sounds);
  }

  setAmbience(name: Ambience, fadeSeconds: number): void {
    if (hasNature(name)) this.ground = name;
    this.ambience.play(name, fadeSeconds);
    this.music.play(name, fadeSeconds);
  }

  setAmbienceLevel(level: number, fadeSeconds: number): void {
    this.ambience.setLevel(level, fadeSeconds);
    this.music.setLevel(level, fadeSeconds);
  }

  setMood(mood: Mood): void {
    this.music.setMood(mood);
  }

  setTea(on: boolean, isTogether: boolean): void {
    this.music.setTea(on, isTogether);
  }

  setHush(on: boolean): void {
    this.mixer.setHush(on);
  }

  setWind(gust: number): void {
    this.ambience.setWind(gust);
  }

  singStone(voice: number, isChorus: boolean): void {
    // Somebody who switched the music off should still hear that a stone woke up.
    if (!this.isMusicOn) return this.play('stone', { strength: isChorus ? 1 : voice / 5 });
    this.music.answer('stone', voice);
    if (isChorus) this.music.answer('chorus');
  }

  setRealityView(on: boolean): void {
    this.mixer.setRealityView(on, this.music.hasTruth);
    this.music.setTruth(on);
  }

  setUnderWater(on: boolean): void {
    this.mixer.setUnderWater(on);
  }

  setPaused(on: boolean): void {
    this.mixer.setPaused(on);
  }

  play(sound: Sound, options: SoundOptions): void {
    const { strength = DEFAULT_STRENGTH, ground = this.ground, side = 0, nearness = 1, notes = ALL_NOTES, year = SOME_YEAR } = options;
    // A discovery is part of the music, if there is any. Its own little tune is
    // for the case that the orchestra is not ready yet, or not wanted.
    if (sound === 'scan-done' && this.isMusicOn && this.music.answer('scan')) return;
    if (sound === 'planet-complete' && this.isMusicOn && this.music.answer('planet')) return;
    const place = { side: Math.max(-1, Math.min(1, side)), nearness: toUnit(nearness) };
    const ladder = (this.isMusicOn && this.music.ladder()) || PLAIN_LADDER;
    this.effects.play(sound, { strength: toUnit(strength), ground, ladder, notes, year }, place);
  }

  hush(sound: Sound): void {
    this.effects.hush(sound);
  }

  arrive(): void {
    this.music.arrive();
  }

  setLoop(loop: Loop, level: number): void {
    this.loops.setLevel(loop, level);
  }
}
