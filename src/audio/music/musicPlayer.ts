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
import { TEA_MUSIC, together, type TeaPlace } from './pieces/tea';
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
  reunion: { piece: together, loudness: 0.72, from: 0 },
  finale: { piece: theme, loudness: 0.7, from: THEME_FINALE },
};

/** All pieces, in the order in which a player probably hears them. */
export const PIECES: readonly Piece[] = [
  theme, flight, twilight, twilightTruth, ice, storm, deep, bare, lava, floes, ash, blue, approach, together,
  // They share nearly all of their notes with the others, so they come last.
  ...Object.values(TEA_MUSIC),
];

/** The music of a place steps back this quickly for her song, and comes back this slowly. In seconds. */
const TEA_FADES = { in: 2.2, out: 2.6, back: 5 };
const TEA_LOUDNESS = 0.76;

const isTeaPlace = (place: Ambience): place is TeaPlace => place in TEA_MUSIC;

/** Plays the music of one place and crossfades to the next. */
export class MusicPlayer {
  private playing: Duet | null = null;
  private place: Ambience = 'silence';
  /** Her song, while somebody drinks tea. The music of the place waits quietly behind it. */
  private tea: Duet | null = null;
  private level = 1;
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
    this.setTea(false);
    this.place = place;
    this.level = 1;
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
    this.level = level;
    (this.tea ?? this.playing)?.setLevel(level, fadeSeconds);
  }

  /**
   * Somebody sits down at a camp of Lima, or gets up again.
   * @param isTogether true if she sits there, too
   */
  setTea(isOn: boolean, isTogether = false): void {
    if (isOn === (this.tea !== null)) return;
    if (this.tea) {
      this.tea.leave(TEA_FADES.out);
      this.leaving.add(this.tea);
      this.tea = null;
      this.playing?.setLevel(this.level, TEA_FADES.back);
      return;
    }
    const alone = isTeaPlace(this.place) ? TEA_MUSIC[this.place] : undefined;
    const piece = alone && isTogether ? together : alone;
    if (!piece) return;
    this.playing?.setLevel(0, TEA_FADES.in);
    this.tea = new Duet(this.studio, this.orchestra, this.outlets, { piece }, 0, TEA_LOUDNESS, NO_MOOD, TEA_FADES.in);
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
    return (this.tea ?? this.playing)?.answer(occasion, voice) ?? false;
  }

  /** @returns the notes that fit right now, or undefined while nothing is playing */
  ladder(): readonly number[] | undefined {
    return (this.tea ?? this.playing)?.ladder();
  }

  /** Jumps to the great moment of the piece, on the next bar. */
  arrive(): void {
    this.playing?.arrive();
  }

  tick(now: number): void {
    this.playing?.tick(now);
    this.tea?.tick(now);
    for (const concert of this.leaving) {
      if (concert.tick(now)) this.leaving.delete(concert);
    }
  }
}
