import { CAMPS, type KeepsakeId } from '../../data/camps';
import { alongSpiral, HEART, LIGHT_PLACES, PATH_END, type Spot } from '../../logic/spiral';
import { css, rgb } from '../color';
import { METAL } from '../props';
import { Random } from '../random';
import { drawKeepsake, LIMA_COLORS } from './keepsakes';
import { CUSHIONS, drawCushion, drawKettle, drawRug, drawTable } from './teaThings';

/**
 * The inside of Lima's ship: one warm room with a round window. It is a picture with a hole,
 * so whatever is behind it can be seen through the window.
 */

type Pen = CanvasRenderingContext2D;

export const CABIN = {
  width: 1280,
  height: 720,
  window: { x: 640, y: 262, radius: 186 },
  /** Where everybody sits. Things here are drawn this much larger than at the camps. */
  floor: 568,
  scale: 2.5,
  /** The middle of both cushions, compared with the middle of the room. */
  seat: 44,
} as const;

/** The nine lamps of the garland. They go on together with the nine lights. */
export const GARLAND: readonly { x: number; y: number }[] = CAMPS.map((_, i) => {
  const share = (i + 0.5) / CAMPS.length;
  // It hangs from five nails, so it makes four soft bows.
  const bow = Math.abs(Math.sin(share * Math.PI * 4));
  return { x: 70 + share * 1140, y: 34 + bow * 30 };
});

/** The shelves on both sides of the window, with a place for everything that she forgot. */
const SHELVES = [
  { x: 92, width: 300, y: 236 },
  { x: 888, width: 300, y: 236 },
  { x: 92, width: 300, y: 372 },
  { x: 888, width: 300, y: 372 },
] as const;
export const SHELF_PLACES: readonly { x: number; y: number }[] = [
  { x: 150, y: 236 },
  { x: 242, y: 236 },
  { x: 334, y: 236 },
  { x: 946, y: 236 },
  { x: 1038, y: 236 },
  { x: 1130, y: 236 },
  { x: 334, y: 372 },
  { x: 946, y: 372 },
  { x: 1038, y: 372 },
];
export const ON_SHELF_SCALE = 1.9;

function outlined(pen: Pen, path: Path2D, fill: string | CanvasGradient, width = 4): void {
  pen.lineJoin = 'round';
  pen.lineWidth = width;
  pen.strokeStyle = METAL.outline;
  pen.stroke(path);
  pen.fillStyle = fill;
  pen.fill(path);
}

const rounded = (x: number, y: number, width: number, height: number, radius: number): Path2D => {
  const path = new Path2D();
  path.roundRect(x, y, width, height, radius);
  return path;
};

/** Everything that never moves. */
export function drawCabin(pen: Pen): void {
  const { width, height, floor } = CABIN;
  drawWall(pen);
  drawFloor(pen);
  drawWindow(pen);
  for (const shelf of SHELVES) drawShelf(pen, shelf);
  drawClutter(pen);
  drawGarland(pen);
  pen.save();
  pen.translate(width / 2, floor);
  pen.scale(CABIN.scale, CABIN.scale);
  drawRug(pen, 92);
  drawCushion(pen, -CABIN.seat, CUSHIONS.yours);
  drawCushion(pen, CABIN.seat, CUSHIONS.hers, 1);
  drawTable(pen);
  drawKettle(pen, 2, -17);
  pen.restore();
  // The corners are dark, and the light is where the two of you are.
  const shade = pen.createRadialGradient(width / 2, 430, 240, width / 2, 430, 820);
  shade.addColorStop(0, 'rgba(14, 6, 20, 0)');
  shade.addColorStop(1, 'rgba(14, 6, 20, 0.78)');
  pen.save();
  pen.globalCompositeOperation = 'source-atop';
  pen.fillStyle = shade;
  pen.fillRect(0, 0, width, height);
  pen.restore();
}

function drawWall(pen: Pen): void {
  const { width, floor } = CABIN;
  const wall = pen.createLinearGradient(0, 0, 0, floor);
  wall.addColorStop(0, '#3b2036');
  wall.addColorStop(0.55, '#5a2f40');
  wall.addColorStop(1, '#6b3a42');
  pen.fillStyle = wall;
  pen.fillRect(0, 0, width, floor);
  // The ship is round, so the panels of the wall bend a little.
  const random = new Random('cabin wall');
  for (let i = 0; i <= 12; i++) {
    const x = (i / 12) * width;
    const bend = (x - width / 2) * 0.09;
    pen.beginPath();
    pen.moveTo(x - bend, 0);
    pen.quadraticCurveTo(x + bend * 0.5, floor / 2, x - bend, floor);
    pen.lineWidth = 3;
    pen.strokeStyle = 'rgba(36, 14, 34, 0.55)';
    pen.stroke();
    pen.lineWidth = 1.2;
    pen.strokeStyle = 'rgba(255, 190, 140, 0.13)';
    pen.translate(3, 0);
    pen.stroke();
    pen.translate(-3, 0);
    pen.fillStyle = 'rgba(255, 205, 160, 0.3)';
    for (const y of [26, 176, 470, 578]) {
      pen.beginPath();
      pen.arc(x - bend + 12 + random.between(-1, 1), y, 2.1, 0, Math.PI * 2);
      pen.fill();
    }
  }
  // A rail of wood all around the room.
  pen.fillStyle = '#7d4a42';
  pen.fillRect(0, floor - 62, width, 12);
  pen.fillStyle = 'rgba(255, 214, 170, 0.24)';
  pen.fillRect(0, floor - 62, width, 2);
  pen.fillStyle = 'rgba(30, 10, 30, 0.35)';
  pen.fillRect(0, floor - 50, width, 50);
}

function drawFloor(pen: Pen): void {
  const { width, height, floor } = CABIN;
  const top = floor - 22;
  const wood = pen.createLinearGradient(0, top, 0, height);
  wood.addColorStop(0, '#6a3b38');
  wood.addColorStop(1, '#2c1622');
  pen.fillStyle = wood;
  pen.fillRect(0, top, width, height - top);
  pen.strokeStyle = 'rgba(28, 10, 24, 0.55)';
  pen.lineWidth = 2;
  pen.beginPath();
  pen.moveTo(0, top);
  pen.lineTo(width, top);
  // Boards that run away from you.
  for (let i = -14; i <= 14; i++) {
    pen.moveTo(width / 2 + i * 62, top);
    pen.lineTo(width / 2 + i * 118, height);
  }
  pen.stroke();
}

function drawWindow(pen: Pen): void {
  const { x, y, radius } = CABIN.window;
  const ring = (size: number): Path2D => {
    const path = new Path2D();
    path.arc(x, y, size, 0, Math.PI * 2);
    return path;
  };
  const brass = pen.createLinearGradient(x - radius, y - radius, x + radius, y + radius);
  brass.addColorStop(0, '#f2c07a');
  brass.addColorStop(0.5, '#b8713f');
  brass.addColorStop(1, '#7c4434');
  outlined(pen, ring(radius + 24), brass, 7);
  pen.lineWidth = 2.5;
  pen.strokeStyle = 'rgba(70, 28, 30, 0.6)';
  pen.stroke(ring(radius + 9));
  for (let i = 0; i < 16; i++) {
    const turn = (i / 16) * Math.PI * 2 + 0.2;
    pen.beginPath();
    pen.arc(x + Math.cos(turn) * (radius + 16), y + Math.sin(turn) * (radius + 16), 3.6, 0, Math.PI * 2);
    pen.fillStyle = '#5c2f2c';
    pen.fill();
    pen.beginPath();
    pen.arc(x + Math.cos(turn) * (radius + 16) - 0.8, y + Math.sin(turn) * (radius + 16) - 0.8, 1.5, 0, Math.PI * 2);
    pen.fillStyle = '#ffdca6';
    pen.fill();
  }
  pen.save();
  pen.globalCompositeOperation = 'destination-out';
  pen.fill(ring(radius));
  pen.restore();
  // The edge of the frame throws a shadow on the glass, and the lamp a soft reflection.
  const rim = pen.createRadialGradient(x, y, radius - 26, x, y, radius);
  rim.addColorStop(0, 'rgba(10, 4, 16, 0)');
  rim.addColorStop(1, 'rgba(10, 4, 16, 0.7)');
  pen.fillStyle = rim;
  pen.fill(ring(radius));
  pen.save();
  pen.clip(ring(radius - 6));
  pen.lineCap = 'round';
  pen.strokeStyle = 'rgba(255, 226, 190, 0.1)';
  pen.lineWidth = 15;
  pen.beginPath();
  pen.arc(x, y, radius - 30, Math.PI * 1.08, Math.PI * 1.32);
  pen.stroke();
  pen.lineWidth = 7;
  pen.beginPath();
  pen.arc(x, y, radius - 52, Math.PI * 1.12, Math.PI * 1.22);
  pen.stroke();
  pen.restore();
}

function drawShelf(pen: Pen, { x, width, y }: (typeof SHELVES)[number]): void {
  for (const at of [x + 26, x + width - 34]) outlined(pen, new Path2D(`M${at} ${y + 8} l8 0 l0 24 q-8 -4 -8 -24Z`), '#7a4638', 3.4);
  outlined(pen, rounded(x, y, width, 11, 3), LIMA_COLORS.wood, 4);
  pen.fillStyle = 'rgba(255, 226, 180, 0.4)';
  pen.fillRect(x + 4, y + 2, width - 8, 2);
}

/** Somebody has lived here for an afternoon, and for forty years. */
function drawClutter(pen: Pen): void {
  const { floor } = CABIN;
  // Books, and a small plant that is doing very well.
  let x = 116;
  for (const [width, height, color] of [[17, 62, '#8a3f4c'], [13, 54, '#4f9fb8'], [20, 66, '#c9785a'], [12, 58, '#3f8f86'], [16, 50, '#e8c983']] as const) {
    outlined(pen, rounded(x, 372 - height, width, height, 2), color, 3.4);
    pen.fillStyle = 'rgba(255, 240, 214, 0.5)';
    pen.fillRect(x + 3, 372 - height + 9, width - 6, 3);
    x += width + 2;
  }
  const leaves = '#5f9a5c';
  for (const [dx, dy, turn] of [[-15, -52, -0.7], [0, -64, 0], [15, -51, 0.7], [-22, -34, -1.2], [21, -35, 1.2]] as const) {
    pen.save();
    pen.translate(1130 + dx * 0.4, 348);
    pen.rotate(turn);
    const leaf = new Path2D(`M0 0 Q-9 ${dy * 0.5} 0 ${dy} Q9 ${dy * 0.5} 0 0Z`);
    outlined(pen, leaf, leaves, 3);
    pen.restore();
  }
  outlined(pen, new Path2D('M1112 346 L1148 346 L1142 372 L1118 372Z'), LIMA_COLORS.coral, 3.6);
  drawMap(pen, 66, 60);
  drawClock(pen, 1160, 108);
  // A sleeping bag that has been rolled up in a hurry.
  outlined(pen, rounded(74, floor - 52, 128, 46, 22), '#3f6f86', 4);
  for (const at of [104, 166]) {
    pen.fillStyle = LIMA_COLORS.gold;
    pen.fillRect(at, floor - 52, 7, 46);
  }
  pen.beginPath();
  pen.arc(97, floor - 29, 12, 0.4, Math.PI * 1.8);
  pen.lineWidth = 3;
  pen.strokeStyle = '#274a5e';
  pen.stroke();
  // Her tool box, always open.
  outlined(pen, rounded(1064, floor - 54, 126, 50, 5), LIMA_COLORS.coralDark, 4);
  outlined(pen, new Path2D(`M1060 ${floor - 54} l134 0 l-8 -14 l-118 0Z`), LIMA_COLORS.coral, 4);
  outlined(pen, rounded(1112, floor - 42, 30, 12, 3), LIMA_COLORS.gold, 3);
}

/** How big her own map is, compared with the lights in the sky. */
const HER_MAP = 0.68;

/** Nine dots, and the path that winds from one to the next. She has drawn it on the way, and where it ends, there is a cross. */
function drawMap(pen: Pen, x: number, y: number): void {
  pen.save();
  pen.translate(x + 84, y + 44);
  pen.rotate(-0.04);
  outlined(pen, rounded(-78, -40, 156, 96, 2), '#e9d6b4', 3.6);
  const onPaper = (place: Spot): readonly [number, number] => [(place.x - HEART.x) * HER_MAP + 2, (place.y - HEART.y) * HER_MAP + 9];
  const dots = LIGHT_PLACES.map(onPaper);
  pen.beginPath();
  for (const place of alongSpiral(0, PATH_END, 90)) pen.lineTo(...onPaper(place));
  pen.setLineDash([5, 5]);
  pen.lineWidth = 2;
  pen.strokeStyle = LIMA_COLORS.coral;
  pen.stroke();
  pen.setLineDash([]);
  const [crossX, crossY] = onPaper(HEART);
  pen.beginPath();
  for (const side of [-1, 1]) {
    pen.moveTo(crossX - 4, crossY - 4 * side);
    pen.lineTo(crossX + 4, crossY + 4 * side);
  }
  pen.lineWidth = 2.6;
  pen.stroke();
  for (const [dx, dy] of dots) {
    pen.beginPath();
    pen.arc(dx, dy, 3.6, 0, Math.PI * 2);
    pen.fillStyle = '#7c4a3c';
    pen.fill();
  }
  pen.beginPath();
  pen.arc(0, -38, 3.6, 0, Math.PI * 2);
  pen.fillStyle = LIMA_COLORS.gold;
  pen.fill();
  pen.restore();
}

/** It shows a quarter past four, on an afternoon that lasts forty years. The thin hand is drawn by the scene. */
export const CLOCK = { x: 1160, y: 108, radius: 33 };
function drawClock(pen: Pen, x: number, y: number): void {
  const face = new Path2D();
  face.arc(x, y, CLOCK.radius, 0, Math.PI * 2);
  outlined(pen, face, '#f7ecd6', 9);
  pen.lineWidth = 4;
  pen.strokeStyle = LIMA_COLORS.gold;
  pen.stroke(face);
  pen.strokeStyle = METAL.outline;
  for (let i = 0; i < 12; i++) {
    const turn = (i / 12) * Math.PI * 2;
    pen.lineWidth = i % 3 === 0 ? 3 : 1.5;
    pen.beginPath();
    pen.moveTo(x + Math.cos(turn) * 26, y + Math.sin(turn) * 26);
    pen.lineTo(x + Math.cos(turn) * 29, y + Math.sin(turn) * 29);
    pen.stroke();
  }
  for (const [turn, length, width] of [[(4.27 / 12) * Math.PI * 2, 14, 4], [(16 / 60) * Math.PI * 2, 22, 3]] as const) {
    pen.lineWidth = width;
    pen.lineCap = 'round';
    pen.beginPath();
    pen.moveTo(x, y);
    pen.lineTo(x + Math.sin(turn) * length, y - Math.cos(turn) * length);
    pen.stroke();
  }
}

function drawGarland(pen: Pen): void {
  pen.beginPath();
  for (let i = 0; i <= 80; i++) {
    const share = i / 80;
    pen.lineTo(40 + share * 1200, 20 + Math.abs(Math.sin(share * Math.PI * 4)) * 30);
  }
  pen.lineWidth = 3;
  pen.strokeStyle = '#2b1526';
  pen.stroke();
  for (const { x, y } of GARLAND) {
    const bulb = new Path2D();
    bulb.ellipse(x, y, 7, 9.5, 0, 0, Math.PI * 2);
    outlined(pen, rounded(x - 4.5, y - 15, 9, 8, 2), METAL.dark, 2);
    outlined(pen, bulb, css(rgb('#8a5f52')), 3);
  }
}

/** One of her things, large enough for the shelf. Its foot is in the middle of the lower edge. */
export function drawOnShelf(pen: Pen, id: KeepsakeId): void {
  pen.scale(ON_SHELF_SCALE, ON_SHELF_SCALE);
  drawKeepsake(pen, id);
}
