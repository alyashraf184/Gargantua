import { AmbiencePlayer } from './ambience';
import { EffectPlayer } from './effects';
import type { Ambience, Ground, Loop, Mood, Sound, SoundOptions } from './gameAudio';
import { LoopPlayer } from './loops';
import { Mixer } from './mixer';
import { MusicPlayer } from './music/musicPlayer';
import type { Orchestra } from './music/orchestra';
import { toUnit } from './noteMath';
import { makeStudio } from './studio';

const DEFAULT_STRENGTH = 0.5;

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

  constructor(
    private readonly context: BaseAudioContext,
    orchestra: Orchestra,
  ) {
    const studio = makeStudio(context);
    this.mixer = new Mixer(context);
    this.ambience = new AmbiencePlayer(studio, this.mixer.world);
    this.music = new MusicPlayer(studio, orchestra, {
      dry: this.mixer.world.dry,
      hall: this.mixer.world.reverb,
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

  setAmbience(name: Ambience, fadeSeconds: number): void {
    if (name === 'twilight' || name === 'ice' || name === 'lava') this.ground = name;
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

  setWind(gust: number): void {
    this.ambience.setWind(gust);
  }

  singStone(voice: number, isChorus: boolean): void {
    this.music.answer('stone', voice);
    if (isChorus) this.music.answer('chorus');
  }

  setRealityView(on: boolean): void {
    this.mixer.setRealityView(on);
  }

  play(sound: Sound, { strength = DEFAULT_STRENGTH, ground = this.ground }: SoundOptions): void {
    // A discovery is part of the music, if there is any. Its own little tune is
    // for the case that the orchestra is not ready yet.
    if (sound === 'scan-done' && this.music.answer('scan')) return;
    if (sound === 'planet-complete' && this.music.answer('planet')) return;
    this.effects.play(sound, { strength: toUnit(strength), ground });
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
