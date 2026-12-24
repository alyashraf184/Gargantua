import type { Tag } from '../data/types';
import { el } from './dom';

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

const SVG = 'http://www.w3.org/2000/svg';

function shape(name: string, attributes: Record<string, string>): SVGElement {
  const element = document.createElementNS(SVG, name);
  for (const [key, value] of Object.entries(attributes)) element.setAttribute(key, value);
  return element;
}

/**
 * The little picture of a tag: a full disc, a dashed ring or a wire triangle.
 * They match how things look in Reality View, and they work without color.
 */
export function tagIcon(tag: Tag): SVGSVGElement {
  const icon = document.createElementNS(SVG, 'svg');
  icon.setAttribute('viewBox', '0 0 24 24');
  icon.setAttribute('aria-hidden', 'true');
  const line = { fill: 'none', stroke: 'currentColor' };
  if (tag === 'measured') {
    icon.append(shape('circle', { cx: '12', cy: '12', r: '9', fill: 'currentColor' }));
  } else if (tag === 'theory') {
    icon.append(
      shape('circle', {
        ...line,
        cx: '12',
        cy: '12',
        r: '9',
        'stroke-width': '3',
        'stroke-dasharray': '5.4 4',
      }),
    );
  } else {
    icon.append(
      shape('path', {
        ...line,
        d: 'M12 3 22 20H2Z M12 3 12 13 M2 20 12 13 M22 20 12 13',
        'stroke-width': '1.6',
        'stroke-linejoin': 'round',
      }),
    );
  }
  return icon;
}

/** Icon and word together, such as "● MEASURED". */
export function tagBadge(tag: Tag): HTMLElement {
  return el('span', { className: `tag tag--${tag}` }, tagIcon(tag), TAG_INFO[tag].label);
}
