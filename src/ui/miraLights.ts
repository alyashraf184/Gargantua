import { SONG } from '../data/song';
import '../styles/miraLights.css';
import { picture, svg } from './svg';

/**
 * Where the nine lights stand. They light up in the order of the journey, and only
 * whoever has many of them can see what the picture is: a cup, with steam above it.
 */
const PLACES: readonly (readonly [x: number, y: number])[] = [
  [36, 62],
  [58, 122],
  [118, 122],
  [160, 104],
  [172, 76],
  [140, 62],
  [76, 40],
  [96, 24],
  [84, 6],
];

/** The part of the drawing that can be seen. */
const VIEW_BOX = { x: 14, y: -10, width: 180, height: 148 };

/** Where one of the lights is, from the upper left corner of a picture that is this wide. */
export function lightPlace(index: number, width: number): { x: number; y: number } {
  const scale = width / VIEW_BOX.width;
  const [x, y] = PLACES[index];
  return { x: (x - VIEW_BOX.x) * scale, y: (y - VIEW_BOX.y) * scale };
}

/** Which lights belong together, by number. */
const LINES: readonly (readonly [from: number, to: number])[] = [
  [0, 1], [1, 2], [2, 3], [3, 4], [4, 5], [5, 2], [5, 0], [6, 7], [7, 8],
];

const GLOW = 'mira-glow';

/** Every light is bright in the middle, and fades away softly. */
function glow(): SVGDefsElement {
  const steps = [[0, 0.95], [0.18, 0.62], [0.45, 0.2], [0.75, 0.05], [1, 0]] as const;
  const stops = steps.map(([offset, solid]) => svg('stop', { offset, 'stop-color': '#ffc766', 'stop-opacity': solid }));
  return svg('defs', {}, svg('radialGradient', { id: GLOW }, ...stops));
}

/** The nine lights of Mira, as small stars. The ones that are on are golden, and the others are only outlines. */
export class MiraLights {
  readonly element: SVGSVGElement;
  private readonly stars: readonly SVGGElement[];
  private readonly lines: readonly SVGLineElement[];

  constructor(on: ReadonlySet<number>, className = '') {
    this.lines = LINES.map(([from, to]) => {
      const [[x1, y1], [x2, y2]] = [PLACES[from], PLACES[to]];
      return svg('line', { x1, y1, x2, y2, class: 'mira-lights__line' });
    });
    this.stars = PLACES.map(([cx, cy], index) => {
      const star = svg(
        'g',
        { class: 'mira-lights__star' },
        svg('circle', { cx, cy, r: 17, class: 'mira-lights__halo', fill: `url(#${GLOW})` }),
        svg('circle', { cx, cy, r: 3.2, class: 'mira-lights__core' }),
      );
      star.style.setProperty('--at', `${SONG[index].at}s`);
      star.style.transformOrigin = `${cx}px ${cy}px`;
      return star;
    });
    this.element = picture(`${VIEW_BOX.x} ${VIEW_BOX.y} ${VIEW_BOX.width} ${VIEW_BOX.height}`, `mira-lights ${className}`.trim(), glow(), ...this.lines, ...this.stars);
    this.set(on);
  }

  set(on: ReadonlySet<number>): void {
    this.stars.forEach((star, index) => star.classList.toggle('is-on', on.has(index)));
    this.lines.forEach((line, i) => line.classList.toggle('is-on', LINES[i].every((index) => on.has(index))));
  }

  /** Every light swells when its note comes. Call it together with the sound. */
  sing(): void {
    const { classList } = this.element;
    classList.remove('is-singing');
    // The browser has to notice that it was gone, or the movement would not begin again.
    void this.element.getBoundingClientRect();
    classList.add('is-singing');
  }
}
