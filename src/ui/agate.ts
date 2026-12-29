import type { Planet, Tag } from '../data/types';
import '../styles/agate.css';
import { picture, svg } from './svg';

/**
 * Agate is a stone with thin wavy rings inside. A polished slice of it is the
 * motif of the whole game, so the menus wear a little of it too.
 */

type Stone = Planet['terrain'] | Tag | 'plain' | 'hidden';

/** Ring colors from the rim of a slice to its heart. */
export const STONE: Readonly<Record<Stone, readonly string[]>> = {
  twilight: ['#4a2440', '#8f3f4a', '#2f1a38', '#d9693f', '#ffb27a', '#7a3148', '#ffd9a8'],
  ice: ['#1d2f55', '#3d6a94', '#16213f', '#7fb6d4', '#e2f2f8', '#345b86', '#bfe0ee'],
  lava: ['#2a151c', '#5c1f1f', '#160d12', '#c4431f', '#ff8a3c', '#3c161b', '#ffcf7a'],
  storm: ['#16423f', '#2f7f74', '#102e36', '#7fd0b0', '#e6f8ea', '#5c5a8a', '#c9b8f2'],
  deep: ['#14344f', '#2f7f96', '#0f1f45', '#8fd6d6', '#f0fbf8', '#6a62a8', '#d3c8f4'],
  bare: ['#3c2126', '#a8523a', '#241318', '#d9a07c', '#f5e4cc', '#6b2f2c', '#ffd2a6'],
  floes: ['#154a5e', '#3f9ea6', '#0e3043', '#ff9c86', '#fff1e6', '#1f6f7c', '#ffcdb0'],
  ash: ['#3a3140', '#b0613a', '#241d2c', '#f0c552', '#ffeab0', '#6a5a66', '#ff9a4a'],
  blue: ['#12307a', '#3f86d8', '#0b1c52', '#a8dcff', '#f4fcff', '#2456b8', '#ffd08a'],
  plain: ['#5a3a55', '#a86a5c', '#33203e', '#e59a6d', '#ffd2a6', '#8a5560', '#fff0dc'],
  // These are frames: thin rings around a dark heart that holds a picture.
  measured: ['#6e4a2a', '#ffd27a', '#3a2433', '#c98a4a', '#5a3436', '#ffe2a8', '#171130'],
  theory: ['#27446b', '#8fd0ff', '#1b2348', '#4f86b8', '#263866', '#c2e6ff', '#121430'],
  imagined: ['#4a3c7a', '#cdbdff', '#261d4a', '#8470c0', '#3a2f66', '#e4dbff', '#151030'],
  hidden: ['#2c2542', '#4a4164', '#211b35', '#3c3454', '#2a2340', '#564c72', '#39304f'],
};

type Point = readonly [x: number, y: number];

const round = (value: number): number => Math.round(value * 10) / 10;

/** Draws a soft curve that passes close to all the points. */
function softCurve(points: readonly Point[], closed: boolean): string {
  const between = ([ax, ay]: Point, [bx, by]: Point): string =>
    `${round((ax + bx) / 2)} ${round((ay + by) / 2)}`;
  const corners = points.map(([x, y]) => `${round(x)} ${round(y)}`);
  const last = points.length - 1;
  let path = closed ? `M${between(points[last]!, points[0]!)}` : `M${corners[0]}`;
  for (let i = closed ? 0 : 1; i < last; i += 1) {
    path += `Q${corners[i]} ${between(points[i]!, points[i + 1]!)}`;
  }
  return closed
    ? `${path}Q${corners[last]} ${between(points[last]!, points[0]!)}Z`
    : `${path}L${corners[last]}`;
}

/**
 * One ring around (0, 0). All rings with the same seed share the same dents,
 * and `depth` lets them change slowly from one ring to the next, like in stone.
 */
function ring(radius: number, seed: number, depth: number, turn = 1): string {
  const steps = Math.round(36 * turn);
  const points: Point[] = [];
  for (let i = 0; i < (turn === 1 ? steps : steps + 1); i += 1) {
    const angle = (i / steps) * turn * Math.PI * 2;
    const dents =
      0.055 * Math.sin(2 * angle + seed) +
      0.04 * Math.sin(3 * angle + seed * 2.3 + depth * 0.9) +
      0.022 * Math.sin(6 * angle + seed * 3.1 - depth * 1.4);
    const distance = radius * (1 + dents);
    points.push([Math.cos(angle) * distance, Math.sin(angle) * distance]);
  }
  return softCurve(points, turn === 1);
}

interface SliceOptions {
  className?: string;
  /** How big the innermost ring is, compared with the whole slice. */
  heart?: number;
}

/** A whole polished slice. Different seeds give different stones. */
export function agateSlice(
  colors: readonly string[],
  seed: number,
  { className = '', heart = 0.17 }: SliceOptions = {},
): SVGSVGElement {
  const rings = colors.map((color, index) => {
    const wayIn = (1 - heart) * (index / (colors.length - 1));
    // Rings that lie close together must have almost the same shape, or they
    // would cross. That is why the depth grows with the distance.
    return svg('path', { d: ring(46 * (1 - wayIn), seed, wayIn * 7), fill: color });
  });
  return picture('-50 -50 100 100', `agate-slice ${className}`.trim(), ...rings);
}

/** Bands that grow out of a corner of a panel. CSS decides which corner. */
export function agateCorner(className = ''): SVGSVGElement {
  const lines = Array.from({ length: 11 }, (_, index) =>
    svg('path', {
      d: ring(16 + index * 7 + (index % 3) * 2.5, 1.9, index * 0.5, 0.25),
      class: `agate-corner__band agate-corner__band--${index % 3}`,
      opacity: round((1 - index / 12) * 10) / 10,
    }),
  );
  return picture('0 0 100 100', `agate-corner ${className}`.trim(), ...lines);
}

/** A thin line with a small stone in the middle. */
export function agateDivider(): HTMLElement {
  const divider = document.createElement('div');
  divider.className = 'agate-divider';
  divider.append(agateSlice(STONE.plain, 4.2));
  return divider;
}

/** A row of small stones, one per thing to find. The found ones are polished. */
export function pebbles(found: number, total: number): HTMLElement {
  const row = document.createElement('span');
  row.className = 'pebbles';
  row.setAttribute('aria-hidden', 'true');
  for (let i = 0; i < total; i += 1) {
    const seed = 1.3 + i * 1.7;
    row.append(
      i < found
        ? agateSlice(STONE.plain, seed, { className: 'pebble' })
        : picture(
            '-50 -50 100 100',
            'pebble pebble--missing',
            svg('path', { d: ring(40, seed, 0) }),
          ),
    );
  }
  return row;
}
