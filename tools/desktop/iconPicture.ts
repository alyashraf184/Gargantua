import { drawAstronaut, PAINTED_SUIT, type Pose } from '../../src/art/astronaut';
import { paintPlanet } from '../../src/art/planetDisc';

/** Paints the program's icon: the explorer in front of a banded planet. */

const LOOKING: Pose = {
  step: 0, pace: 0, air: 0, fall: 0, squash: 0, weight: 0, scan: 0, rest: 0, swim: 0, tilt: 0, wings: 0,
  time: 1,
  scarf: [{ x: -4, y: -36 }, { x: -11, y: -37 }, { x: -18, y: -35 }, { x: -25, y: -37 }, { x: -32, y: -35 }],
};

function planet(size: number): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = size;
  const look = { seed: 'icon', colors: ['#ffd9a0', '#f09a58', '#c9543f', '#f2a566', '#a03c48', '#e8834e'], waves: 0.5 };
  paintPlanet(canvas.getContext('2d')!, look, { x: 0.35, y: -0.5, z: 0.9, color: '#ffe2c0' });
  return canvas;
}

/** @returns a square picture, ready to be stored as a PNG file. */
export function iconPicture(size: number): string {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = size;
  const pen = canvas.getContext('2d')!;
  // Everything below is drawn on an imaginary sheet of 100 x 100.
  pen.scale(size / 100, size / 100);

  pen.beginPath();
  pen.roundRect(2, 2, 96, 96, 22);
  pen.clip();
  const night = pen.createLinearGradient(0, 0, 0, 100);
  night.addColorStop(0, '#1a1236');
  night.addColorStop(1, '#4a1f45');
  pen.fillStyle = night;
  pen.fillRect(0, 0, 100, 100);
  pen.fillStyle = '#f8f1e7';
  for (const [x, y, r] of [[16, 20, 1.3], [30, 12, 0.9], [14, 44, 0.9], [44, 22, 1.1]]) {
    pen.beginPath();
    pen.arc(x, y, r, 0, Math.PI * 2);
    pen.fill();
  }
  pen.drawImage(planet(Math.ceil(size * 0.9)), 34, 8, 78, 78);

  // In a tiny icon, only the helmet is big enough to be recognized.
  const isTiny = size <= 32;
  const zoom = isTiny ? 3 : 2.35;
  pen.translate(isTiny ? 44 : 43, isTiny ? 200 : 166);
  pen.scale(zoom, zoom);
  drawAstronaut(pen, LOOKING, { ...PAINTED_SUIT, outlineWidth: isTiny ? 2.4 : 1.8 });
  return canvas.toDataURL('image/png');
}
