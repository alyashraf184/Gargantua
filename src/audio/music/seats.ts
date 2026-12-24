import type { Instrument } from '../workshop/craft';
import type { Soloist } from './score';

/** Where music goes: straight ahead, into the hall, and to the echo. */
export interface MusicOutlets {
  dry: AudioNode;
  hall: AudioNode;
  echo: AudioNode;
}

/** Where a player sits. More hall means farther away. */
interface Seat {
  dry: number;
  hall: number;
  echo?: number;
  /** -1 is left, 1 is right. */
  pan?: number;
  /** Takes away everything below this pitch. Two basses at once would be mud. */
  cutBelow?: number;
}

export type Player = Instrument | Soloist | 'drum' | 'surge';

const SEATS: Readonly<Record<Player, Seat>> = {
  strings: { dry: 0.62, hall: 0.55, cutBelow: 150 },
  horns: { dry: 0.4, hall: 0.7, pan: 0.16, cutBelow: 90 },
  choir: { dry: 0.34, hall: 0.85, cutBelow: 170 },
  halo: { dry: 0.5, hall: 0.6, cutBelow: 150 },
  basses: { dry: 0.9, hall: 0.14 },
  piano: { dry: 0.72, hall: 0.42, echo: 0.14, pan: 0.08, cutBelow: 80 },
  harp: { dry: 0.5, hall: 0.4, echo: 0.34, pan: -0.22, cutBelow: 90 },
  kalimba: { dry: 0.62, hall: 0.36, echo: 0.36, pan: 0.2, cutBelow: 120 },
  bells: { dry: 0.34, hall: 0.7, echo: 0.36, cutBelow: 250 },
  bowls: { dry: 0.6, hall: 0.8, echo: 0.16, cutBelow: 110 },
  voice: { dry: 0.42, hall: 0.8, echo: 0.2, cutBelow: 180 },
  cello: { dry: 0.72, hall: 0.5, echo: 0.08, pan: -0.1, cutBelow: 60 },
  flute: { dry: 0.5, hall: 0.75, echo: 0.22, pan: 0.12, cutBelow: 200 },
  drum: { dry: 0.75, hall: 0.35 },
  surge: { dry: 0.5, hall: 0.6 },
};

/**
 * Puts a player on their seat: everything from `sound` goes out from there.
 *
 * @returns a function that takes the seat away again
 */
export function takeSeat(sound: AudioNode, player: Player, outlets: MusicOutlets): () => void {
  const { context } = sound;
  const seat = SEATS[player];
  let last = sound;
  if (seat.cutBelow !== undefined) {
    last = last.connect(
      new BiquadFilterNode(context, { type: 'highpass', frequency: seat.cutBelow, Q: 0.5 }),
    );
  }
  if (seat.pan !== undefined) {
    last = last.connect(new StereoPannerNode(context, { pan: seat.pan }));
  }
  const outputs: AudioNode[] = [];
  const send = (outlet: AudioNode, amount: number): void => {
    if (amount === 0) return;
    const gain = new GainNode(context, { gain: amount });
    last.connect(gain).connect(outlet);
    outputs.push(gain);
  };
  send(outlets.dry, seat.dry);
  send(outlets.hall, seat.hall);
  send(outlets.echo, seat.echo ?? 0);
  return () => {
    for (const output of outputs) output.disconnect();
  };
}
