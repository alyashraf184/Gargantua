import type { Pen, PictureSize } from '../paintTexture';

/**
 * The measurements of the ship, shared by the painted and the wireframe version
 * so that both always line up. Points are measured from the middle of the hull,
 * x to the right and y downward.
 */

export const WINDOW = { x: 0, y: -1, glass: 17, frame: 22 } as const;

/** Where the flame comes out. */
export const NOZZLE_Y = 42;

export const LEGS = {
  hipX: 21,
  hipY: 25,
  footX: 41,
  /** The middle of the hull is this far above the ground with stretched legs. */
  hullHeight: 57,
  /** How far the hull sinks when the legs are fully pressed together. */
  travel: 13,
  sleeve: 17,
  rod: 24,
} as const;

/** Size of each picture, and where its middle point is. */
export const PICTURES = {
  hull: { width: 108, height: 116, originX: 54, originY: 67 },
  sleeve: { width: 12, height: 22, originX: 6, originY: 2 },
  rod: { width: 8, height: 30, originX: 4, originY: 26 },
  foot: { width: 28, height: 14, originX: 14, originY: 11 },
  flame: { width: 48, height: 96, originX: 24, originY: 6 },
} as const satisfies Record<string, PictureSize>;

/** Trace the round body. */
export function traceBody(pen: Pen): void {
  pen.beginPath();
  pen.moveTo(0, -35);
  pen.bezierCurveTo(22, -35, 38, -18, 38, 3);
  pen.bezierCurveTo(38, 20, 27, 31, 13, 31);
  pen.lineTo(-13, 31);
  pen.bezierCurveTo(-27, 31, -38, 20, -38, 3);
  pen.bezierCurveTo(-38, -18, -22, -35, 0, -35);
  pen.closePath();
}

/** Trace the engine bell under the body. */
export function traceBell(pen: Pen): void {
  pen.beginPath();
  pen.moveTo(-8, 29);
  pen.quadraticCurveTo(-8, 37, -12.5, NOZZLE_Y);
  pen.quadraticCurveTo(0, NOZZLE_Y + 5, 12.5, NOZZLE_Y);
  pen.quadraticCurveTo(8, 37, 8, 29);
  pen.closePath();
}

/** Trace one of the two small engines on the sides. */
export function tracePod(pen: Pen, side: -1 | 1): void {
  pen.beginPath();
  pen.roundRect(side * 40 - 7.5, -4, 15, 23, 7.5);
}

/** How wide the body is at a height, measured from the middle to the edge. */
export function bodyHalfWidth(y: number): number {
  const curves = [
    [0, -35, 22, -35, 38, -18, 38, 3],
    [38, 3, 38, 20, 27, 31, 13, 31],
  ] as const;
  const [x0, y0, x1, y1, x2, y2, x3, y3] = y < 3 ? curves[0] : curves[1];
  // Walk along the curve until we reach the height we want.
  for (let t = 0; t <= 1; t += 0.01) {
    const u = 1 - t;
    const along = u ** 3 * y0 + 3 * u ** 2 * t * y1 + 3 * u * t ** 2 * y2 + t ** 3 * y3;
    if (along >= y) return u ** 3 * x0 + 3 * u ** 2 * t * x1 + 3 * u * t ** 2 * x2 + t ** 3 * x3;
  }
  return x3;
}
