/** A rectangle, with its top left corner at x, y. */
export interface Area {
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface Point {
  x: number;
  y: number;
}

/** The upper edge of some land. Our Terrain fits this description. */
export interface Outline {
  groundY(x: number): number;
  cliffs: readonly { x: number; top: number; bottom: number }[];
}

/**
 * A map that answers: how deep inside the shape is this spot? The edge is 0,
 * inside is above 0 and outside is below 0, all in pixels.
 *
 * Only every few pixels is stored (a "cell"). Values in between are blended,
 * which is much faster and looks the same.
 */
export interface Field {
  area: Area;
  cell: number;
  columns: number;
  rows: number;
  depths: Float32Array;
}

function emptyField(area: Area, cell: number): Field {
  const columns = Math.ceil(area.width / cell) + 1;
  const rows = Math.ceil(area.height / cell) + 1;
  return { area, cell, columns, rows, depths: new Float32Array(columns * rows) };
}

/**
 * The map for a whole landscape.
 *
 * It starts from the points along the surface. Each cell then asks its
 * neighbors "which surface point is closest to you?" and checks whether that one
 * is closest to it too. Two sweeps over the map are enough to reach every cell.
 */
export function fieldBelow(outline: Outline, area: Area, cell = 4): Field {
  const field = emptyField(area, cell);
  const { columns, rows, depths } = field;
  const nearestX = new Float32Array(columns * rows);
  const nearestY = new Float32Array(columns * rows);
  const distance = new Float32Array(columns * rows).fill(Infinity);

  const offer = (column: number, row: number, x: number, y: number): void => {
    if (column < 0 || row < 0 || column >= columns || row >= rows) return;
    const index = row * columns + column;
    const d = Math.hypot(area.x + column * cell - x, area.y + row * cell - y);
    if (d >= distance[index]) return;
    distance[index] = d;
    nearestX[index] = x;
    nearestY[index] = y;
  };
  const askNeighbor = (column: number, row: number, dx: number, dy: number): void => {
    const c = column + dx;
    const r = row + dy;
    if (c < 0 || r < 0 || c >= columns || r >= rows) return;
    const index = r * columns + c;
    if (distance[index] < Infinity) offer(column, row, nearestX[index], nearestY[index]);
  };

  for (const { x, y } of pointsAlong(outline, area)) {
    const column = Math.round((x - area.x) / cell);
    const row = Math.round((y - area.y) / cell);
    for (let dy = -1; dy <= 1; dy++) {
      for (let dx = -1; dx <= 1; dx++) offer(column + dx, row + dy, x, y);
    }
  }

  // Once from top to bottom, once from bottom to top.
  for (const down of [1, -1]) {
    for (let step = 0; step < rows; step++) {
      const row = down === 1 ? step : rows - 1 - step;
      for (let column = 0; column < columns; column++) {
        askNeighbor(column, row, -1, 0);
        askNeighbor(column, row, 0, -down);
        askNeighbor(column, row, -1, -down);
        askNeighbor(column, row, 1, -down);
      }
      for (let column = columns - 1; column >= 0; column--) askNeighbor(column, row, 1, 0);
    }
  }

  for (let column = 0; column < columns; column++) {
    const ground = outline.groundY(area.x + column * cell);
    for (let row = 0; row < rows; row++) {
      const index = row * columns + column;
      depths[index] = area.y + row * cell >= ground ? distance[index] : -distance[index];
    }
  }
  return field;
}

function* pointsAlong(outline: Outline, area: Area): Generator<Point> {
  const step = 2;
  for (let x = area.x; x <= area.x + area.width; x += step) yield { x, y: outline.groundY(x) };
  for (const { x, top, bottom } of outline.cliffs) {
    for (let y = top; y <= bottom; y += step) yield { x, y };
  }
}

/** The map for a closed shape, such as a rock. The points go around its edge. */
export function fieldInside(points: readonly Point[], area: Area, cell = 2): Field {
  const field = emptyField(area, cell);
  const { columns, rows, depths } = field;
  for (let row = 0; row < rows; row++) {
    for (let column = 0; column < columns; column++) {
      depths[row * columns + column] = depthInside(
        points,
        area.x + column * cell,
        area.y + row * cell,
      );
    }
  }
  return field;
}

function depthInside(points: readonly Point[], x: number, y: number): number {
  let closest = Infinity;
  let isInside = false;
  let from = points[points.length - 1];
  for (const to of points) {
    const dx = to.x - from.x;
    const dy = to.y - from.y;
    const length = dx * dx + dy * dy || 1;
    const t = Math.min(1, Math.max(0, ((x - from.x) * dx + (y - from.y) * dy) / length));
    closest = Math.min(closest, Math.hypot(x - from.x - dx * t, y - from.y - dy * t));
    // Walking right from this spot, every edge we cross flips inside and outside.
    if (from.y > y !== to.y > y && x < from.x + ((y - from.y) / dy) * dx) isInside = !isInside;
    from = to;
  }
  return isInside ? closest : -closest;
}

/** The smallest rectangle around some points, with extra room on every side. */
export function areaAround(points: readonly Point[], room: number): Area {
  const xs = points.map((point) => point.x);
  const ys = points.map((point) => point.y);
  const x = Math.floor(Math.min(...xs) - room);
  const y = Math.floor(Math.min(...ys) - room);
  return {
    x,
    y,
    width: Math.ceil(Math.max(...xs) + room) - x,
    height: Math.ceil(Math.max(...ys) + room) - y,
  };
}
