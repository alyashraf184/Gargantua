import type { Ambience } from '../gameAudio';
import type { Studio } from '../studio';
import type { Orchestra } from './orchestra';
import { Concert } from './concert';
import { approach } from './pieces/approach';
import { ice } from './pieces/ice';
import { lava } from './pieces/lava';
import { theme, THEME_FINALE } from './pieces/theme';
import { twilight } from './pieces/twilight';
import type { Piece } from './score';

interface Choice {
  piece: Piece;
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
  twilight: { piece: twilight, loudness: 0.7 },
  ice: { piece: ice, loudness: 0.7 },
  lava: { piece: lava, loudness: 0.7 },
  ending: { piece: approach, loudness: 0.7, from: 0 },
  finale: { piece: theme, loudness: 0.7, from: THEME_FINALE },
};

/** All pieces, in the order in which a player probably hears them. */
export const PIECES: readonly Piece[] = [theme, twilight, ice, lava, approach];

/** Plays the music of one place and crossfades to the next. */
export class MusicPlayer {
  private playing: Concert | null = null;
  private readonly leaving = new Set<Concert>();
  /** Where each piece stopped, so it can go on there. */
  private readonly bookmarks = new Map<Piece, number>();
  private discoveries = 1;

  constructor(
    private readonly studio: Studio,
    private readonly orchestra: Orchestra,
    private readonly outlets: { dry: AudioNode; hall: AudioNode },
  ) {}

  play(place: Ambience, fadeSeconds: number): void {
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
    const { piece, loudness, from = this.bookmarks.get(piece) ?? 0 } = choice;
    this.playing = new Concert(
      this.studio,
      this.orchestra,
      this.outlets,
      piece,
      from,
      loudness,
      this.discoveries,
      fadeSeconds,
    );
  }

  setLevel(level: number, fadeSeconds: number): void {
    this.playing?.setLevel(level, fadeSeconds);
  }

  /** The share of things the player has found, from 0 to 1. More of it, more voices. */
  setDiscoveries(share: number): void {
    this.discoveries = share;
    this.playing?.setDiscoveries(share);
  }

  tick(now: number): void {
    this.playing?.tick(now);
    for (const concert of this.leaving) {
      if (concert.tick(now)) this.leaving.delete(concert);
    }
  }
}
