import type { UpgradeId } from '../data/upgrades';
import { picture, svg } from './svg';

const DARK = '#241532';
const METAL = '#f1e8dc';
const TEAL = '#5fdcc8';
const FIRE = '#f08a4b';
const HEART = 'M0 12C-16 1-13-11-5-11-2-11 0-9 0-6 0-9 2-11 5-11 13-11 16 1 0 12Z';

type Part = SVGElement;

const heart = (x: number, y: number, scale: number, fill: string): Part =>
  svg('path', { d: HEART, fill, stroke: DARK, 'stroke-width': 1.6, transform: `translate(${x} ${y}) scale(${scale})` });

const plus = (x: number, y: number): Part[] => [
  svg('circle', { cx: x, cy: y, r: 7, fill: METAL, stroke: DARK, 'stroke-width': 2 }),
  svg('path', { d: `M${x - 3.5} ${y}h7M${x} ${y - 3.5}v7`, stroke: DARK, 'stroke-width': 2.4, 'stroke-linecap': 'round' }),
];

const DRAW: Readonly<Record<UpgradeId, () => Part[]>> = {
  jetpack: () => [
    svg('path', { d: 'M12 32q4 12 5 13 1-1 5-13ZM26 32q4 12 5 13 1-1 5-13Z', fill: FIRE }),
    svg('path', { d: 'M14 32q2 6 3 7 1-1 3-7ZM28 32q2 6 3 7 1-1 3-7Z', fill: '#ffe2a0' }),
    svg('path', { d: 'M20 14h8v10h-8z', fill: TEAL, stroke: DARK, 'stroke-width': 2 }),
    svg('rect', { x: 10, y: 5, width: 13, height: 27, rx: 6, fill: METAL, stroke: DARK, 'stroke-width': 2 }),
    svg('rect', { x: 25, y: 5, width: 13, height: 27, rx: 6, fill: METAL, stroke: DARK, 'stroke-width': 2 }),
    svg('path', { d: 'M10 14h13M25 14h13', stroke: FIRE, 'stroke-width': 4 }),
  ],
  'heat-shield': () => [
    svg('path', { d: 'M24 3 41 9v14c0 11-8 18-17 22C15 41 7 34 7 23V9Z', fill: METAL, stroke: DARK, 'stroke-width': 2 }),
    svg('path', { d: 'M24 8 36 12v11c0 8-6 13-12 16-6-3-12-8-12-16V12Z', fill: '#b8502f' }),
    svg('path', { d: 'M24 13c2 6 8 8 8 14a8 8 0 0 1-16 0c0-4 3-5 4-9 2 1 3 2 3 4 1-2 2-5 1-9Z', fill: '#ffb347' }),
    svg('path', { d: 'M24 24c1 3 4 3 4 6a4 4 0 0 1-8 0c0-2 3-3 4-6Z', fill: '#fff3cf' }),
  ],
  'air-tank': () => [
    svg('path', { d: 'M21 9V5h12v9', fill: 'none', stroke: METAL, 'stroke-width': 3.4 }),
    svg('rect', { x: 10, y: 9, width: 21, height: 35, rx: 9, fill: METAL, stroke: DARK, 'stroke-width': 2 }),
    svg('path', { d: 'M10 21h21M10 34h21', stroke: TEAL, 'stroke-width': 4 }),
    svg('circle', { cx: 38, cy: 33, r: 4.4, fill: 'none', stroke: '#bdfff2', 'stroke-width': 2.2 }),
    svg('circle', { cx: 42, cy: 23, r: 3, fill: 'none', stroke: '#bdfff2', 'stroke-width': 2 }),
    svg('circle', { cx: 37.5, cy: 18, r: 1.8, fill: '#bdfff2' }),
  ],
  'strong-pulse': () => [
    svg('circle', { cx: 24, cy: 24, r: 20, fill: 'none', stroke: TEAL, 'stroke-width': 2.4, 'stroke-dasharray': '9 5' }),
    svg('circle', { cx: 24, cy: 24, r: 13, fill: 'none', stroke: '#bdfff2', 'stroke-width': 3 }),
    svg('circle', { cx: 24, cy: 24, r: 6, fill: METAL, stroke: DARK, 'stroke-width': 2 }),
  ],
  battery: () => [
    svg('rect', { x: 18, y: 3, width: 12, height: 6, rx: 2, fill: METAL }),
    svg('rect', { x: 11, y: 8, width: 26, height: 36, rx: 6, fill: METAL, stroke: DARK, 'stroke-width': 2 }),
    svg('rect', { x: 15, y: 12, width: 18, height: 28, rx: 3, fill: '#12514f' }),
    svg('path', { d: 'M26 14 17 28h6l-2 10 10-14h-6z', fill: '#bdfff2' }),
  ],
  'extra-heart': () => [heart(22, 24, 1.45, '#c8453f'), heart(22, 23.5, 0.8, '#ffd3a6'), ...plus(37, 36)],
  'another-heart': () => [
    heart(31, 17, 1.05, '#8d2a45'),
    heart(19, 27, 1.3, '#c8453f'),
    heart(19, 26.5, 0.7, '#ffd3a6'),
    ...plus(38, 37),
  ],
  // The round nose of the ship, with bolted plates on it.
  'ship-armor': () => [
    svg('path', { d: 'M24 3c13 0 19 10 19 22 0 8-3 14-6 18H11c-3-4-6-10-6-18C5 13 11 3 24 3Z', fill: METAL, stroke: DARK, 'stroke-width': 2 }),
    svg('path', { d: 'M24 9c9 0 13 7 13 16 0 5-1 9-3 12H14c-2-3-3-7-3-12 0-9 4-16 13-16Z', fill: '#b98a6a', stroke: DARK, 'stroke-width': 2 }),
    svg('path', { d: 'M24 9v28M11 24h26', stroke: DARK, 'stroke-width': 2 }),
    ...[[17, 17], [31, 17], [17, 31], [31, 31]].map(([cx, cy]) => svg('circle', { cx, cy, r: 2.4, fill: '#ffe2a0' })),
  ],
};

export const upgradeIcon = (id: UpgradeId): SVGSVGElement => picture('0 0 48 48', 'upgrade__icon', ...DRAW[id]());
