import type { Ambience, GameAudio, Loop, Sound, SoundOptions } from './gameAudio';
import { PIECES } from './music/musicPlayer';
import { Orchestra } from './music/orchestra';
import { toUnit } from './noteMath';
import { SoundEngine } from './soundEngine';

/** How often the engine plans new notes and cleans up, in milliseconds. */
const TICK_MS = 200;
/** Time to fade out before the sound falls asleep, in milliseconds. */
const FALL_ASLEEP_MS = 300;

const AMBIENCE_FADE_SECONDS = 3;
const LEVEL_FADE_SECONDS = 1;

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
  private ambience: Ambience = 'silence';
  private ambienceLevel = 1;
  private discoveries = 1;
  private realityView = false;
  private readonly loops = new Map<Loop, number>();

  constructor() {
    // Making instruments is not playing them, so this may start right away. The
    // first piece is ready before most people have pressed their first key.
    this.orchestra.prepare(PIECES[0]);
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
    for (const piece of PIECES) this.orchestra.prepare(piece);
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

  setAmbience(name: Ambience, fadeSeconds = AMBIENCE_FADE_SECONDS): void {
    if (name === this.ambience) return;
    // A new place starts clean, so nothing from the old one can get stuck.
    for (const loop of this.loops.keys()) this.setLoop(loop, 0);
    this.setRealityView(false);
    this.ambienceLevel = 1;
    this.ambience = name;
    this.tell((engine) => engine.setAmbience(name, fadeSeconds));
  }

  setAmbienceLevel(level: number, fadeSeconds = LEVEL_FADE_SECONDS): void {
    const wanted = toUnit(level);
    if (wanted === this.ambienceLevel) return;
    this.ambienceLevel = wanted;
    this.tell((engine) => engine.setAmbienceLevel(wanted, fadeSeconds));
  }

  setDiscoveries(share: number): void {
    this.discoveries = toUnit(share);
    this.tell((engine) => engine.setDiscoveries(this.discoveries));
  }

  setRealityView(on: boolean): void {
    if (on === this.realityView) return;
    this.realityView = on;
    this.tell((engine) => engine.setRealityView(on));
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
    engine.setRealityView(this.realityView);
    engine.setDiscoveries(this.discoveries);
    engine.setAmbience(this.ambience, AMBIENCE_FADE_SECONDS);
    engine.setAmbienceLevel(this.ambienceLevel, AMBIENCE_FADE_SECONDS);
    for (const [loop, level] of this.loops) engine.setLoop(loop, level);
  }
}
