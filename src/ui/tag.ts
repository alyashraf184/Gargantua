import type { Tag } from '../data/types';
import { el } from './dom';
import { picture, svg } from './svg';

/** What each tag means, in the words used all over the game. */
export const TAG_INFO: Readonly<Record<Tag, { label: string; meaning: string }>> = {
  measured: {
    label: 'MEASURED',
    meaning: 'Observed, or calculated directly from observations.',
  },
  theory: {
    label: 'THEORY',
    meaning: 'Supported or being tested by scientists, but not confirmed.',
  },
  imagined: {
    label: 'IMAGINED',
    meaning: 'Invented for this game.',
  },
};

/**
 * The little picture of a tag: a full disc, a dashed ring or a wire triangle.
 * They match how things look in Reality View, and they work without color.
 */
export function tagIcon(tag: Tag): SVGSVGElement {
  const line = { fill: 'none', stroke: 'currentColor' };
  const circle = { cx: 12, cy: 12, r: 9 };
  const wires = 'M12 3 22 20H2Z M12 3 12 13 M2 20 12 13 M22 20 12 13';
  const shape =
    tag === 'measured'
      ? svg('circle', { ...circle, fill: 'currentColor' })
      : tag === 'theory'
        ? svg('circle', { ...circle, ...line, 'stroke-width': 3, 'stroke-dasharray': '5.4 4' })
        : svg('path', { ...line, d: wires, 'stroke-width': 1.6, 'stroke-linejoin': 'round' });
  return picture('0 0 24 24', 'tag__icon', shape);
}

/** Icon and word together, such as "● MEASURED". */
export function tagBadge(tag: Tag): HTMLElement {
  return el('span', { className: `tag tag--${tag}` }, tagIcon(tag), TAG_INFO[tag].label);
}
