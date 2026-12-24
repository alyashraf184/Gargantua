import type { Instrument } from '../workshop/craft';
import type { Orchestra } from './orchestra';
import { BLOOM, playNote } from './playNote';
import type { ReplyNote } from './replies';
import { takeSeat, type MusicOutlets } from './seats';

/** How loud each instrument answers, compared with the piece that is playing. */
const LOUDNESS: Partial<Readonly<Record<Instrument, number>>> = {
  bowls: 0.62,
  harp: 0.4,
  kalimba: 0.62,
  bells: 0.42,
  halo: 0.3,
  choir: 0.42,
};
const USUAL_LOUDNESS = 0.4;

/**
 * Players who do not follow the sheet music. They sit between the others and
 * wait until something happens in the game that they can answer.
 */
export class Guests {
  private readonly seats = new Map<Instrument, { input: GainNode; leave: () => void }>();

  constructor(
    private readonly orchestra: Orchestra,
    private readonly outlets: MusicOutlets,
  ) {}

  play(notes: readonly ReplyNote[], now: number): void {
    for (const { on, key, delay, seconds, force } of notes) {
      const at = now + delay;
      playNote(this.orchestra, this.seatOf(on), { on, key, at, end: at + seconds, force, touch: BLOOM });
    }
  }

  leave(): void {
    for (const { leave } of this.seats.values()) leave();
    this.seats.clear();
  }

  private seatOf(instrument: Instrument): AudioNode {
    const known = this.seats.get(instrument);
    if (known) return known.input;
    const { context } = this.outlets.dry;
    const input = new GainNode(context, { gain: LOUDNESS[instrument] ?? USUAL_LOUDNESS });
    this.seats.set(instrument, { input, leave: takeSeat(input, instrument, this.outlets) });
    return input;
  }
}
