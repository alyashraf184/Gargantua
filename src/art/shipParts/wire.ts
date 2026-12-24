import type { Pen } from '../paintTexture';
import { bodyHalfWidth, LEGS, NOZZLE_Y, WINDOW } from './shape';

/** The wireframe ship: the bare triangles that a computer model is made of. */

const LINE = '#9fb4d8';
/** Nearly the background of Reality View, so lines behind do not shine through. */
const INSIDE = 'rgba(5, 6, 13, 0.9)';

type Point = readonly [x: number, y: number];

/**
 * Draw rows of points as a net of triangles, with a stronger line around it.
 * Every row needs the same number of points.
 */
function paintNet(pen: Pen, rows: readonly (readonly Point[])[]): void {
  const first = rows[0] ?? [];
  const last = rows.at(-1) ?? [];
  const right = rows.map((row) => row.at(-1) ?? [0, 0] as const);
  const left = rows.map((row) => row[0] ?? [0, 0] as const).reverse();
  pen.beginPath();
  for (const [x, y] of [...first, ...right, ...[...last].reverse(), ...left]) pen.lineTo(x, y);
  pen.closePath();
  pen.fillStyle = INSIDE;
  pen.fill();
  pen.lineJoin = 'round';
  pen.strokeStyle = LINE;
  pen.lineWidth = 1.3;
  pen.stroke();

  pen.beginPath();
  rows.forEach((row, r) => {
    row.forEach((point, c) => {
      const next = row[c + 1];
      const below = rows[r + 1];
      if (next) line(pen, point, next);
      if (below?.[c]) line(pen, point, below[c]);
      // Alternate the slanted lines, so the net does not look combed.
      const [from, to] = (r + c) % 2 === 0 ? [point, below?.[c + 1]] : [next, below?.[c]];
      if (from && to) line(pen, from, to);
    });
  });
  pen.globalAlpha = 0.5;
  pen.lineWidth = 0.7;
  pen.stroke();
  pen.globalAlpha = 1;
}

function line(pen: Pen, from: Point, to: Point): void {
  pen.moveTo(from[0], from[1]);
  pen.lineTo(to[0], to[1]);
}

/** Points on a row of a round thing, closer together toward the edges. */
function roundRow(x: number, y: number, halfWidth: number, count: number, sag: number): Point[] {
  return Array.from({ length: count }, (_, i) => {
    const angle = (i / (count - 1) - 0.5) * Math.PI;
    return [x + Math.sin(angle) * halfWidth, y + Math.cos(angle) * sag] as const;
  });
}

export function paintWireHull(pen: Pen): void {
  pen.strokeStyle = LINE;
  pen.lineWidth = 1.3;
  pen.beginPath();
  for (const [x, y] of [[0, -38], [1, -45], [4, -52], [9, -58]] as const) pen.lineTo(x, y);
  pen.stroke();
  pen.beginPath();
  for (const [x, y] of [[9.5, -64], [13, -60], [9.5, -56], [6, -60]] as const) pen.lineTo(x, y);
  pen.closePath();
  pen.stroke();

  for (const side of [-1, 1]) {
    const pod = [[-4, 3], [0, 7], [8, 7.5], [15, 7], [19, 3]] as const;
    paintNet(pen, pod.map(([y, halfWidth]) => roundRow(side * 40, y, halfWidth, 4, 0.8)));
  }
  const bell = [[29, 8], [36, 9], [NOZZLE_Y, 12.5]] as const;
  paintNet(pen, bell.map(([y, halfWidth]) => roundRow(0, y, halfWidth, 5, 2)));
  const body = [-34.6, -30, -21, -10, 3, 15, 25, 31];
  paintNet(pen, body.map((y) => roundRow(0, y, bodyHalfWidth(y), 9, bodyHalfWidth(y) * 0.09)));
  paintWireWindow(pen);
}

function paintWireWindow(pen: Pen): void {
  const ring = (radius: number, turn = 0): Point[] =>
    Array.from({ length: 13 }, (_, i) => {
      const angle = ((i + turn) / 12) * Math.PI * 2;
      return [WINDOW.x + Math.cos(angle) * radius, WINDOW.y + Math.sin(angle) * radius] as const;
    });
  const outer = ring(WINDOW.frame);
  const inner = ring(WINDOW.glass, 0.5);
  pen.beginPath();
  for (const [x, y] of outer) pen.lineTo(x, y);
  pen.fillStyle = INSIDE;
  pen.fill();
  pen.lineWidth = 1.2;
  pen.stroke();
  pen.beginPath();
  for (const [x, y] of inner) pen.lineTo(x, y);
  pen.stroke();

  pen.beginPath();
  outer.forEach((point, i) => {
    const near = inner[i];
    const before = inner[i - 1];
    if (near) line(pen, point, near);
    if (before) line(pen, point, before);
  });
  pen.globalAlpha = 0.5;
  pen.lineWidth = 0.7;
  pen.stroke();
  pen.globalAlpha = 1;
}

export function paintWireSleeve(pen: Pen): void {
  const rows = [0, 6, 12, LEGS.sleeve];
  paintNet(pen, rows.map((y) => [[-3.6, y], [3.6, y]] as const));
}

export function paintWireRod(pen: Pen): void {
  const rows = [-LEGS.rod, -16, -8, 0];
  paintNet(pen, rows.map((y) => [[-1.9, y], [1.9, y]] as const));
}

export function paintWireFoot(pen: Pen): void {
  const rows = [[-8.5, 4], [-5.5, 9.5], [0, 11.5]] as const;
  paintNet(pen, rows.map(([y, halfWidth]) => roundRow(0, y, halfWidth, 5, 0.8)));
}

export function paintWireFlame(pen: Pen): void {
  const rows = [[1, 8], [14, 10], [34, 8], [58, 4.5], [84, 0.5]] as const;
  paintNet(pen, rows.map(([y, halfWidth]) => roundRow(0, y, halfWidth, 4, 1)));
}
