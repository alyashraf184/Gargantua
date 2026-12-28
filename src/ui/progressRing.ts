import '../styles/progressRing.css';
import { picture, svg } from './svg';

const RADIUS = 47;
/** Empty space between two pieces, in degrees. */
const GAP = 13;

function arc(from: number, to: number): string {
  const at = (degrees: number): string => {
    const angle = ((degrees - 90) * Math.PI) / 180;
    return `${(Math.cos(angle) * RADIUS).toFixed(2)} ${(Math.sin(angle) * RADIUS).toFixed(2)}`;
  };
  return `M${at(from)}A${RADIUS} ${RADIUS} 0 0 1 ${at(to)}`;
}

/**
 * A ring around a planet with one piece for every thing to find there. It starts at
 * the top and fills up like a clock, so it is always in the middle of its planet.
 */
export function progressRing(found: number, total: number): SVGSVGElement {
  const piece = 360 / total;
  return picture(
    '-50 -50 100 100',
    'progress-ring',
    ...Array.from({ length: total }, (_, index) =>
      svg('path', {
        d: arc(index * piece + GAP / 2, (index + 1) * piece - GAP / 2),
        class: index < found ? 'progress-ring__piece progress-ring__piece--found' : 'progress-ring__piece',
      }),
    ),
  );
}
