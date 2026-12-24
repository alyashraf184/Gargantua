import { frequencyOfKey } from '../noteMath';
import { ENSEMBLES, renderEnsemble } from './ensemble';
import { renderHall } from './hall';
import type { Sample } from './sample';
import { renderStruck, STRUCK } from './struck';

export type HeldInstrument = keyof typeof ENSEMBLES;
export type StruckInstrument = keyof typeof STRUCK;
export type Instrument = HeldInstrument | StruckInstrument;

/** What the game can order from the workshop. */
export type Order =
  | { make: 'note'; instrument: Instrument; key: number }
  | { make: 'hall'; sampleRate: number };

export interface Delivery {
  order: Order;
  sample: Sample;
}

export const isHeld = (instrument: Instrument): instrument is HeldInstrument =>
  instrument in ENSEMBLES;

export function craft(order: Order): Sample {
  if (order.make === 'hall') return renderHall(order.sampleRate);
  const { instrument, key } = order;
  const frequency = frequencyOfKey(key);
  return isHeld(instrument)
    ? renderEnsemble(ENSEMBLES[instrument], frequency)
    : renderStruck(STRUCK[instrument], frequency);
}
