import { NO_MOOD, type Ambience, type Mood } from '../gameAudio';
import type { Studio } from '../studio';
import type { Orchestra } from './orchestra';
import { Duet } from './duet';
import { approach } from './pieces/approach';
import { ash } from './pieces/ash';
import { bare } from './pieces/bare';
import { blue } from './pieces/blue';
import { deep } from './pieces/deep';
import { flight } from './pieces/flight';
import { floes } from './pieces/floes';
import { ice } from './pieces/ice';
import { lava } from './pieces/lava';
import { storm } from './pieces/storm';
import { theme, THEME_FINALE } from './pieces/theme';
import { twilight, twilightTruth } from './pieces/twilight';
import type { Occasion } from './replies';
import type { Piece } from './score';

interface Choice {
  piece: Piece;
  /** The same piece as it sounds in Reality View. Without it, Reality View only makes the music thin. */
  truth?: Piece;
  /** Change the balance between the pieces here. */
  loudness: number;
  /** Always start with this section, instead of where we stopped last time. */
  from?: number;
}

/** Which music belongs to which place. */
const PROGRAM: Readonly<Record<Exclude<Ambience, 'silence'>, Choice>> = {
  title: { piece: theme, loudness: 0.7 },
  // The same piece as the title, so the music flies on with you without a break.
  space: { piece: theme, loudness: 0.7 },
  // Every flight has its own beginning, and its own end.
  flight: { piece: flight, loudness: 0.62, from: 0 },
  twilight: { piece: twilight, truth: twilightTruth, loudness: 0.7 },
  ice: { piece: ice, loudness: 0.7 },
  lava: { piece: lava, loudness: 0.7 },
  storm: { piece: storm, loudness: 0.7 },
  deep: { piece: deep, loudness: 0.7 },
  bare: { piece: bare, loudness: 0.7 },
  floes: { piece: floes, loudness: 0.7 },
  ash: { piece: ash, loudness: 0.66 },
  blue: { piece: blue, loudness: 0.7 },
  ending: { piece: approach, loudness: 0.7, from: 0 },
  finale: { piece: theme, loudness: 0.7, from: THEME_FINALE },
};

/** All pieces, in the order in which a player probably hears them. */
export const PIECES: readonly Piece[] = [
  theme, flight, twilight, twilightTruth, ice, storm, deep, bare, lava, floes, ash, blue, approach,
];

/** Plays the music of one place and crossfades to the next. */
export class MusicPlayer {
  private playing: Duet | null = null;
  private place: Ambience = 'silence';
  private readonly leaving = new Set<Duet>();
  /** Where each piece stopped, so it can go on there. */
  private readonly bookmarks = new Map<Piece, number>();
  private mood = NO_MOOD;

  constructor(
    private readonly studio: Studio,
    private readonly orchestra: Orchestra,
    private readonly outlets: { dry: AudioNode; hall: AudioNode },
  ) {}

  play(place: Ambience, fadeSeconds: number): void {
    // Coming back from another tab asks for the same place again. Without this,
    // the finale would start a second time on top of itself.
    if (place === this.place) return;
    this.place = place;
    const choice = place === 'silence' ? null : PROGRAM[place];
    const isSamePiece = choice !== null && choice.piece === this.playing?.piece;
    if (isSamePiece && choice.from === undefined) return;
    if (this.playing) {
      this.bookmarks.set(this.playing.piece, this.playing.section);
      this.playing.leave(fadeSeconds);
      this.leaving.add(this.playing);
      this.playing = null;
    }
    if (!choice) return;
    const { piece, truth, loudness, from = this.bookmarks.get(piece) ?? 0 } = choice;
    this.playing = new Duet(
      this.studio,
      this.orchestra,
      this.outlets,
      { piece, truth },
      from,
      loudness,
      this.mood,
      fadeSeconds,
    );
  }

  setLevel(level: number, fadeSeconds: number): void {
    this.playing?.setLevel(level, fadeSeconds);
  }

  /** True if this place has its own music for Reality View. */
  get hasTruth(): boolean {
    return this.playing?.hasTruth ?? false;
  }

  setTruth(isOn: boolean): void {
    this.playing?.setTruth(isOn);
  }

  setMood(mood: Mood): void {
    this.mood = mood;
    this.playing?.setMood(mood);
  }

  /** @returns false if there is no music that could answer. */
  answer(occasion: Occasion, voice = 0): boolean {
    return this.playing?.answer(occasion, voice) ?? false;
  }

  /** @returns the notes that fit right now, or undefined while nothing is playing */
  ladder(): readonly number[] | undefined {
    return this.playing?.ladder();
  }

  /** Jumps to the great moment of the piece, on the next bar. */
  arrive(): void {
    this.playing?.arrive();
  }

  tick(now: number): void {
    this.playing?.tick(now);
    for (const concert of this.leaving) {
      if (concert.tick(now)) this.leaving.delete(concert);
    }
  }
}
