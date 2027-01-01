import { SONG } from '../data/song';
import { alongSpiral, HEART, LIGHT_PLACES, lightSize, PATH_END, pathLight, PICTURE } from '../logic/spiral';
import '../styles/limaLights.css';
import { picture, svg } from './svg';

/** Where one of the lights is, from the upper left corner of a picture that is this wide. */
export function lightPlace(index: number, width: number): { x: number; y: number } {
  const scale = width / PICTURE.width;
  const { x, y } = LIGHT_PLACES[index];
  return { x: (x - PICTURE.x) * scale, y: (y - PICTURE.y) * scale };
}

const GLOW = 'lima-glow';
const DARK = 'lima-dark';
/** The last light has nobody after it. From there, the path goes on into the dark, in this many pieces. */
const TAIL_PIECES = 5;
const LAST = LIGHT_PLACES.length - 1;

/** Something that fades from its middle to its edge. */
const fade = (id: string, color: string, steps: readonly (readonly [at: number, solid: number])[]): SVGRadialGradientElement =>
  svg('radialGradient', { id }, ...steps.map(([offset, solid]) => svg('stop', { offset, 'stop-color': color, 'stop-opacity': solid })));

const line = (from: number, to: number): string =>
  alongSpiral(from, to).map(({ x, y }, i) => `${i === 0 ? 'M' : 'L'}${x.toFixed(2)} ${y.toFixed(2)}`).join('');

/** Two thin rays that cross, as a bright star has them in a photo. */
const rays = (x: number, y: number, long: number): string => {
  const thin = long * 0.045;
  return `M${x - long} ${y}L${x} ${y - thin}L${x + long} ${y}L${x} ${y + thin}ZM${x} ${y - long}L${x + thin} ${y}L${x} ${y + long}L${x - thin} ${y}Z`;
};

/** One piece of the path. It can be seen as soon as the lights at both of its ends are on. */
interface Piece {
  needs: readonly number[];
  element: SVGGElement;
}

/**
 * The nine lights of Lima, as stars on a path that winds around a dark spot. The ones that
 * are on are golden, and the others are only outlines. Nobody is told what it means.
 */
export class LimaLights {
  readonly element: SVGSVGElement;
  private readonly stars: readonly SVGGElement[];
  private readonly path: readonly Piece[];
  private readonly heart = svg('circle', { cx: HEART.x, cy: HEART.y, r: 24, class: 'lima-lights__heart', fill: `url(#${DARK})` });

  constructor(on: ReadonlySet<number>, className = '') {
    const piece = (from: number, to: number, needs: readonly number[]): Piece => {
      const d = line(from, to);
      const element = svg(
        'g',
        { class: 'lima-lights__way' },
        svg('path', { d, class: 'lima-lights__shine' }),
        svg('path', { d, class: 'lima-lights__line' }),
      );
      element.style.setProperty('--light', pathLight((from + to) / 2).toFixed(2));
      return { needs, element };
    };
    const all = LIGHT_PLACES.map((_, index) => index);
    const toNext = all.slice(0, LAST).map((index) => piece(index, index + 1, [index, index + 1]));
    const tail = Array.from({ length: TAIL_PIECES }, (_, i) => {
      const at = (share: number): number => LAST + ((PATH_END - LAST) * share) / TAIL_PIECES;
      return piece(at(i), at(i + 1), all);
    });
    this.path = [...toNext, ...tail];

    this.stars = LIGHT_PLACES.map(({ x: cx, y: cy }, index) => {
      const size = lightSize(index);
      const star = svg(
        'g',
        { class: 'lima-lights__star' },
        svg('circle', { cx, cy, r: 16 * size, class: 'lima-lights__halo', fill: `url(#${GLOW})` }),
        svg('path', { d: rays(cx, cy, 13 * size), class: 'lima-lights__rays' }),
        svg('circle', { cx, cy, r: 2.9 * size, class: 'lima-lights__core' }),
      );
      star.style.setProperty('--at', `${SONG[index].at}s`);
      star.style.transformOrigin = `${cx}px ${cy}px`;
      return star;
    });
    const colors = svg(
      'defs',
      {},
      fade(GLOW, '#ffc766', [[0, 0.95], [0.16, 0.6], [0.4, 0.2], [0.72, 0.05], [1, 0]]),
      fade(DARK, '#05040b', [[0, 1], [0.3, 0.92], [0.62, 0.45], [1, 0]]),
    );
    this.element = picture(
      `${PICTURE.x} ${PICTURE.y} ${PICTURE.width} ${PICTURE.height}`,
      `lima-lights ${className}`.trim(),
      colors,
      this.heart,
      ...this.path.map(({ element }) => element),
      ...this.stars,
    );
    this.set(on);
  }

  set(on: ReadonlySet<number>): void {
    this.stars.forEach((star, index) => star.classList.toggle('is-on', on.has(index)));
    for (const { needs, element } of this.path) element.classList.toggle('is-on', needs.every((index) => on.has(index)));
    this.heart.classList.toggle('is-on', on.size === this.stars.length);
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
