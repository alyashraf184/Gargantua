/**
 * The song of the nine lights. Lima gave every machine one note of it. So the song has
 * gaps as long as machines are silent, and it is whole only at the very end.
 *
 * It uses four notes that fit the bright worlds and the dark ones: D, E, G and A.
 */
export const SONG = [
  { note: 'A4', at: 0 },
  { note: 'D5', at: 0.45 },
  { note: 'E5', at: 0.9 },
  { note: 'G5', at: 1.8 },
  { note: 'E5', at: 2.25 },
  { note: 'D5', at: 2.7 },
  { note: 'A5', at: 3.6 },
  { note: 'G5', at: 4.05 },
  { note: 'D5', at: 4.65 },
] as const;

export const ALL_NOTES: readonly number[] = SONG.map((_, index) => index);

/** The last note needs a moment to fade away. */
const FADES = 1.3;

/** How long the song takes with only these notes. Nobody has to wait for the gaps at its end. */
export const songSeconds = (known: Iterable<number>): number =>
  Math.max(0, ...[...known].map((index) => SONG[index].at + FADES));
