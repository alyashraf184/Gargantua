import {
  NO_MOOD,
  type Ambience,
  type GameAudio,
  type Loop,
  type Mood,
  type Sound,
  type SoundOptions,
} from './gameAudio';
import { PIECES } from './music/musicPlayer';
import { Orchestra } from './music/orchestra';
import { toUnit } from './noteMath';
import { SoundEngine } from './soundEngine';

/** How often the engine plans new notes and cleans up, in milliseconds. */
const TICK_MS = 200;
/** Time to fade out before the sound falls asleep, in milliseconds. */
const FALL_ASLEEP_MS = 300;

const AMBIENCE_FADE_SECONDS = 3;
const WIND_STEP = 0.04;
const LEVEL_FADE_SECONDS = 1;
/** Ordering the notes of one piece takes a moment, so there is a pause for the picture after each. */
const BETWEEN_ORDERS_MS = 120;

/** The game tells its mood every frame. Only changes are worth any work. */
function isSame(a: Mood, b: Mood): boolean {
  return (
    a.isResting === b.isResting &&
    a.isInDanger === b.isInDanger &&
    a.discoveries === b.discoveries &&
    a.stones === b.stones &&
    a.pace === b.pace &&
    a.hint === b.hint
  );
}

/** The browser may refuse to start or pause the sound. Then nothing changes. */
const ignoreRefusal = (): void => {};

/**
 * The real sound of the game.
 *
 * Browsers have rules for sound. It may only start after the player has pressed
 * something, and it is polite to be silent while the tab is hidden. This class
 * takes care of those rules. The SoundEngine makes what we actually hear.
 *
 * While nobody can hear us (before the first key press, in a hidden tab, or at
 * volume 0) the sound sleeps. It then costs nothing, and this class only writes
 * down what the game wants. When it wakes up, it catches up with that list.
 */
export class WebAudio implements GameAudio {
  private context: AudioContext | null = null;
  private engine: SoundEngine | null = null;
  private readonly orchestra = new Orchestra();
  /** Unknown until the first key press. */
  private awake: boolean | null = null;

  // The list: what the game wants to hear right now.
  private volume = 1;
  private balance = { music: 1, sounds: 1 };
  private ambience: Ambience = 'silence';
  private ambienceLevel = 1;
  private mood = NO_MOOD;
  private wind = 0;
  private realityView = false;
  private tea = false;
  private teaIsForTwo = false;
  private hushed = false;
  private underWater = false;
  private paused = false;
  private readonly loops = new Map<Loop, number>();

  constructor() {
    // Making instruments is not playing them, so this may start right away. The
    // first piece is ready before most people have pressed their first key.
    this.prepareFrom(0);
  }

  /** Orders one piece after the other. All at once would freeze the picture. */
  private prepareFrom(index: number): void {
    const piece = PIECES[index];
    if (!piece) return;
    this.orchestra.prepare(piece);
    setTimeout(() => this.prepareFrom(index + 1), BETWEEN_ORDERS_MS);
  }

  unlock(): void {
    if (this.engine) return;
    try {
      const context = new AudioContext();
      this.engine = new SoundEngine(context, this.orchestra);
      this.context = context;
    } catch {
      // This browser has no Web Audio, or no sound device. The game works without.
      return;
    }
    const update = (): void => this.wakeOrSleep();
    document.addEventListener('visibilitychange', update);
    // Some presses do not count for the browser, for example Escape or the start
    // of a touch. If it refused to start the sound, the next press tries again.
    for (const press of ['keydown', 'pointerup', 'click']) window.addEventListener(press, update);
    window.setInterval(() => this.tell((engine) => engine.tick()), TICK_MS);
    update();
  }

  setVolume(volume: number): void {
    this.volume = toUnit(volume);
    this.wakeOrSleep();
    this.tell((engine) => engine.setVolume(this.volume));
  }

  setBalance(music: number, sounds: number): void {
    this.balance = { music: toUnit(music), sounds: toUnit(sounds) };
    this.tell((engine) => engine.setBalance(this.balance.music, this.balance.sounds));
  }

  setAmbience(name: Ambience, fadeSeconds = AMBIENCE_FADE_SECONDS): void {
    if (name === this.ambience) return;
    // A new place starts clean, so nothing from the old one can get stuck.
    for (const loop of this.loops.keys()) this.setLoop(loop, 0);
    this.setRealityView(false);
    this.setTea(false);
    this.setHush(false);
    this.setUnderWater(false);
    this.setPaused(false);
    this.ambienceLevel = 1;
    this.wind = 0;
    this.ambience = name;
    this.tell((engine) => engine.setAmbience(name, fadeSeconds));
  }

  setAmbienceLevel(level: number, fadeSeconds = LEVEL_FADE_SECONDS): void {
    const wanted = toUnit(level);
    if (wanted === this.ambienceLevel) return;
    this.ambienceLevel = wanted;
    this.tell((engine) => engine.setAmbienceLevel(wanted, fadeSeconds));
  }

  setMood(mood: Mood): void {
    if (isSame(mood, this.mood)) return;
    this.mood = mood;
    this.tell((engine) => engine.setMood(mood));
  }

  singStone(voice: number, isChorus: boolean): void {
    this.tell((engine) => engine.singStone(voice, isChorus));
  }

  setWind(gust: number): void {
    // Nobody hears a difference smaller than this, so it is not worth any work.
    if (Math.abs(gust - this.wind) < WIND_STEP) return;
    this.wind = gust;
    this.tell((engine) => engine.setWind(gust));
  }

  setRealityView(on: boolean): void {
    if (on === this.realityView) return;
    this.realityView = on;
    this.tell((engine) => engine.setRealityView(on));
  }

  setTea(on: boolean, isTogether = false): void {
    if (on === this.tea) return;
    this.tea = on;
    this.teaIsForTwo = isTogether;
    this.tell((engine) => engine.setTea(on, isTogether));
  }

  setHush(on: boolean): void {
    if (on === this.hushed) return;
    this.hushed = on;
    this.tell((engine) => engine.setHush(on));
  }

  setUnderWater(on: boolean): void {
    if (on === this.underWater) return;
    this.underWater = on;
    this.tell((engine) => engine.setUnderWater(on));
  }

  setPaused(on: boolean): void {
    if (on === this.paused) return;
    this.paused = on;
    this.tell((engine) => engine.setPaused(on));
  }

  setLoop(loop: Loop, level: number): void {
    const wanted = toUnit(level);
    // The game may call this 60 times a second. Only a change is worth any work.
    if (wanted === (this.loops.get(loop) ?? 0)) return;
    this.loops.set(loop, wanted);
    this.tell((engine) => engine.setLoop(loop, wanted));
  }

  /** A short sound that nobody could hear is simply left out. */
  play(sound: Sound, options: SoundOptions = {}): void {
    this.tell((engine) => engine.play(sound, options));
  }

  hush(sound: Sound): void {
    this.tell((engine) => engine.hush(sound));
  }

  arrive(): void {
    this.tell((engine) => engine.arrive());
  }

  /** Sound is never worth a crash. If something breaks, the rest is silence. */
  private tell(action: (engine: SoundEngine) => void): void {
    if (!this.engine || !this.awake) return;
    try {
      action(this.engine);
    } catch (problem) {
      console.warn('A sound could not be played:', problem);
    }
  }

  private wakeOrSleep(): void {
    const { context, engine } = this;
    if (!context || !engine) return;
    const awake = this.volume > 0 && !document.hidden;
    if (awake && context.state !== 'running') context.resume().catch(ignoreRefusal);
    if (awake === this.awake) return;
    this.awake = awake;
    if (awake) {
      this.tell((it) => this.catchUp(it));
      return;
    }
    // Fade out first. Stopping in the middle of a sound would be a click.
    engine.setVolume(0);
    window.setTimeout(() => {
      if (!this.awake) context.suspend().catch(ignoreRefusal);
    }, FALL_ASLEEP_MS);
  }

  private catchUp(engine: SoundEngine): void {
    engine.setVolume(this.volume);
    engine.setBalance(this.balance.music, this.balance.sounds);
    engine.setRealityView(this.realityView);
    engine.setUnderWater(this.underWater);
    engine.setHush(this.hushed);
    engine.setPaused(this.paused);
    engine.setMood(this.mood);
    engine.setAmbience(this.ambience, AMBIENCE_FADE_SECONDS);
    engine.setTea(this.tea, this.teaIsForTwo);
    engine.setAmbienceLevel(this.ambienceLevel, AMBIENCE_FADE_SECONDS);
    for (const [loop, level] of this.loops) engine.setLoop(loop, level);
  }
}
