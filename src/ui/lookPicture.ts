import type { Tag, TargetLook } from '../data/types';
import '../styles/lookPicture.css';
import { agateSlice, STONE } from './agate';
import { el } from './dom';
import { LOOKS } from './lookShapes';
import { picture, svg } from './svg';

/** "hidden" is for something the player has not found yet. */
export type LookStyle = Tag | 'hidden';

/**
 * The picture of a scan target, drawn the way Reality View would show it:
 * measured things in full color, theories as a dashed outline and imagined
 * things as a wireframe. Something not found yet is only a dark shape.
 */
function lookPicture(look: TargetLook, style: LookStyle): SVGSVGElement {
  const { parts, wire } = LOOKS[look];
  const paths = parts.map(({ path, color, isLine }) =>
    isLine
      ? svg('path', { d: path, class: 'look__line', stroke: color })
      : svg('path', { d: path, class: 'look__shape', fill: color }),
  );
  if (style === 'imagined') paths.push(svg('path', { d: wire, class: 'look__wire' }));
  return picture('0 0 100 100', `look look--${style}`, ...paths);
}

/** The picture inside a slice of agate. Set its size with the CSS font size. */
export function framedLook(look: TargetLook, style: LookStyle): HTMLElement {
  // A different number for each look, so no two stones have the same shape.
  const seed = Object.keys(LOOKS).indexOf(look) * 1.1;
  return el(
    'div',
    { className: 'framed-look' },
    agateSlice(STONE[style], seed, { heart: 0.8 }),
    lookPicture(look, style),
  );
}
