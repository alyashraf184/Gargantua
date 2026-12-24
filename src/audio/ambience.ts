import type { Ambience, Ground } from './gameAudio';
import { HappeningTimer } from './happening';
import { PLACES } from './places';
import type { Studio } from './studio';
import { glide, Voice, type Outlets } from './voice';

/** How loud the nature of each planet is, compared with its music. */
const LOUDNESS: Readonly<Record<Ground, number>> = { twilight: 1.1, ice: 2.2, lava: 0.34 };

/** In space there is no air, so there is nothing to hear but the music. */
const hasNature = (place: Ambience): place is Ground => place in PLACES;

/** After this many fade lengths a place is inaudible and gets taken apart. */
const FADES_UNTIL_GONE = 2.4;
/** Even a fade of zero seconds needs this long, or it would be a click. */
const SHORTEST_GOODBYE = 0.15;

/** A gust of wind: it gets louder and also climbs in pitch. */
const GUST = { pitch: [300, 820], gain: 0.62, seconds: 0.35 } as const;

/** One place that can be heard right now, with everything that belongs to it. */
class PlayingPlace {
  /** All sounds of the place go through these doors, so they can fade together. */
  private readonly doors: { dry: GainNode; reverb: GainNode; echo: GainNode };
  private readonly voices = new Set<Voice>();
  private readonly timers: readonly HappeningTimer[];
  private readonly gust: { pitch: AudioParam; loudness: AudioParam };
  private level = 1;
  private goneAt = Infinity;

  constructor(
    private readonly studio: Studio,
    outlets: Outlets,
    readonly place: Ground,
    fadeSeconds: number,
  ) {
    const { context } = studio;
    const door = (target: AudioNode): GainNode => {
      const gain = new GainNode(context, { gain: 0 });
      gain.connect(target);
      return gain;
    };
    this.doors = {
      dry: door(outlets.dry),
      reverb: door(outlets.reverb),
      echo: door(outlets.echo),
    };
    this.fadeTo(1, fadeSeconds);

    const begin: Parameters<(typeof PLACES)[Ground]>[0] = (placement) => {
      const voice = new Voice(studio, this.doors, placement);
      this.voices.add(voice);
      return voice;
    };
    const happenings = PLACES[place](begin);
    const filter = { type: 'bandpass', frequency: GUST.pitch[0], q: 1.1 } as const;
    this.gust = begin({ dry: 0.8, wet: 0.3 }).hiss({ color: 'pink', filter, gain: 0 });
    this.timers = happenings.map((it) => new HappeningTimer(it, context.currentTime));
  }

  /** 1 is the normal loudness of this place. */
  setLevel(level: number, fadeSeconds: number): void {
    // The same wish again must not disturb a slow fade that is on its way.
    if (level === this.level) return;
    this.level = level;
    this.fadeTo(level, fadeSeconds);
  }

  /** @param strength 0 is calm air and 1 a strong gust. */
  setWind(strength: number): void {
    const now = this.studio.context.currentTime;
    const [low, high] = GUST.pitch;
    glide(this.gust.loudness, GUST.gain * strength, now, GUST.seconds);
    glide(this.gust.pitch, low + (high - low) * strength, now, GUST.seconds);
  }

  /** Starts to fade out. Keep calling tick() until it says that all is gone. */
  leave(fadeSeconds: number): void {
    this.fadeTo(0, fadeSeconds);
    const goodbye = Math.max(SHORTEST_GOODBYE, fadeSeconds * FADES_UNTIL_GONE);
    this.goneAt = this.studio.context.currentTime + goodbye;
    for (const voice of this.voices) voice.stop(this.goneAt);
  }

  /** Returns true when the place has gone and can be forgotten. */
  tick(now: number): boolean {
    for (const voice of this.voices) if (voice.isOver) this.voices.delete(voice);
    if (this.goneAt === Infinity) {
      for (const timer of this.timers) timer.tick(now);
      return false;
    }
    if (now < this.goneAt || this.voices.size > 0) return false;
    for (const door of Object.values(this.doors)) door.disconnect();
    return true;
  }

  private fadeTo(level: number, seconds: number): void {
    const now = this.studio.context.currentTime;
    const gain = LOUDNESS[this.place] * level;
    for (const door of Object.values(this.doors)) glide(door.gain, gain, now, seconds);
  }
}

/** Plays the wind, the ice and the lava of one planet and crossfades to the next. */
export class AmbiencePlayer {
  private current: PlayingPlace | null = null;
  private readonly leaving = new Set<PlayingPlace>();

  constructor(
    private readonly studio: Studio,
    private readonly outlets: Outlets,
  ) {}

  play(name: Ambience, fadeSeconds: number): void {
    const place = hasNature(name) ? name : null;
    if (place === (this.current?.place ?? null)) return;
    if (this.current) {
      this.current.leave(fadeSeconds);
      this.leaving.add(this.current);
    }
    this.current = place && new PlayingPlace(this.studio, this.outlets, place, fadeSeconds);
  }

  setLevel(level: number, fadeSeconds: number): void {
    this.current?.setLevel(level, fadeSeconds);
  }

  setWind(strength: number): void {
    this.current?.setWind(strength);
  }

  tick(now: number): void {
    this.current?.tick(now);
    for (const place of this.leaving) if (place.tick(now)) this.leaving.delete(place);
  }
}
