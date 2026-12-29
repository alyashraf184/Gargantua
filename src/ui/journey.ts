import type { Planet } from '../data/types';
import { countFound } from '../logic/progress';
import { isStopDone, nextStop, type Travels } from '../logic/trip';
import '../styles/journey.css';
import { agateSlice, STONE } from './agate';
import { el } from './dom';
import { progressRing } from './progressRing';

/**
 * The whole trip as one line: a small planet for every stop, in the order of the
 * journey. A finished one shows its colors, and the next one stands out.
 */
export function journey(planets: readonly Planet[], travels: Travels, isCalm: boolean): HTMLElement {
  const { scans } = travels;
  const next = nextStop(planets, travels, isCalm);
  const stops = [...planets].sort((a, b) => a.visitOrder - b.visitOrder);
  return el(
    'div',
    { className: 'journey', attributes: { 'aria-hidden': 'true' } },
    ...stops.map((planet, index) => {
      const state = isStopDone(planet, travels, isCalm) ? 'done' : planet === next ? 'next' : 'ahead';
      const isKnown = state !== 'ahead' || countFound(planet, scans) > 0;
      return el(
        'span',
        { className: `journey__stop journey__stop--${state}` },
        el(
          'span',
          { className: 'journey__planet' },
          agateSlice(isKnown ? STONE[planet.terrain] : STONE.hidden, 1.3 + index * 1.7),
          progressRing(countFound(planet, scans), planet.targets.length),
        ),
        el('span', { className: 'journey__number', text: String(index + 1) }),
      );
    }),
  );
}
