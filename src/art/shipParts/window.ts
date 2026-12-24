import type { Pen } from '../paintTexture';
import { BRASS, fade, outline } from './colors';
import { WINDOW } from './shape';

/** The round window. Lit, it is the coziest spot in the whole star system. */
export function paintWindow(pen: Pen, isLit: boolean): void {
  const { glass } = WINDOW;
  if (!isLit) paintFrame(pen);

  pen.beginPath();
  pen.arc(0, 0, glass, 0, Math.PI * 2);
  pen.fillStyle = fade(
    pen.createRadialGradient(-3, -5, 1, 0, 0, glass),
    isLit
      ? [[0, '#fffbe2'], [0.35, '#ffe39a'], [0.75, '#ffb757'], [1, '#d9773a']]
      : [[0, '#4a3a5c'], [0.6, '#2f2547'], [1, '#1b1531']],
  );
  pen.fill();
  pen.save();
  pen.clip();
  pen.fillStyle = isLit ? '#8c4327' : '#1c1530';
  pen.strokeStyle = pen.fillStyle;
  paintCabin(pen);
  pen.restore();
  paintGlass(pen);
}

function paintFrame(pen: Pen): void {
  const { frame } = WINDOW;
  pen.beginPath();
  pen.arc(0, 0, frame, 0, Math.PI * 2);
  pen.fillStyle = fade(pen.createLinearGradient(-frame, -6, frame, 6), BRASS);
  pen.fill();
  outline(pen);
  pen.fillStyle = '#ffe3b5';
  for (let i = 0; i < 8; i++) {
    const angle = ((i + 0.5) / 8) * Math.PI * 2;
    pen.beginPath();
    pen.arc(Math.cos(angle) * 19.6, Math.sin(angle) * 19.6, 0.9, 0, Math.PI * 2);
    pen.fill();
  }
}

/** What you can see inside: a hanging lamp, a plant and two books on a shelf. */
function paintCabin(pen: Pen): void {
  pen.fillRect(-18, 10, 36, 9);
  paintPlant(pen);
  // Two books, one leaning on the other.
  pen.fillRect(-12.5, 3.5, 2.6, 7);
  pen.save();
  pen.translate(-9.2, 10.4);
  pen.rotate(-0.26);
  pen.fillRect(0, -6.4, 2.2, 6.4);
  pen.restore();
  // The lamp.
  pen.lineWidth = 0.9;
  pen.beginPath();
  pen.moveTo(-6, -18);
  pen.lineTo(-6, -10.5);
  pen.stroke();
  pen.beginPath();
  pen.arc(-6, -8, 3, Math.PI, 0);
  pen.fill();
}

function paintPlant(pen: Pen): void {
  pen.beginPath();
  pen.moveTo(6.5, 5.6);
  pen.lineTo(13, 5.6);
  pen.lineTo(11.8, 10.5);
  pen.lineTo(7.7, 10.5);
  pen.fill();
  pen.lineWidth = 0.8;
  pen.beginPath();
  pen.moveTo(9.8, 6);
  pen.quadraticCurveTo(10.6, 0, 9.2, -6);
  pen.stroke();
  // Pairs of leaves along the stem: where, which way, how long.
  const leaves: [number, number, number, number][] = [
    [10.1, 2.8, -1.15, 5], [10.2, 1.8, 1.05, 4.6], [10, -1.2, -0.95, 4.4], [9.9, -2.2, 0.95, 4.2],
    [9.2, -5.2, -0.15, 3.6],
  ];
  for (const [x, y, lean, length] of leaves) {
    pen.save();
    pen.translate(x, y);
    pen.rotate(lean);
    pen.beginPath();
    pen.ellipse(0, -length / 2, 1.25, length / 2, 0, 0, Math.PI * 2);
    pen.fill();
    pen.restore();
  }
}

/** You, looking out. Painted on its own, because you are not always inside. */
export function paintPilot(pen: Pen): void {
  pen.save();
  pen.beginPath();
  pen.arc(0, 0, WINDOW.glass - 0.8, 0, Math.PI * 2);
  pen.clip();
  // Only a dark shape against the warm light: shoulders, head and a glass helmet.
  pen.fillStyle = '#7d3826';
  pen.beginPath();
  pen.moveTo(-11.5, 18);
  pen.bezierCurveTo(-11.5, 10.5, -8, 8.6, -4.6, 8.2);
  pen.lineTo(1, 8.2);
  pen.bezierCurveTo(4.4, 8.6, 7.6, 10.5, 7.6, 18);
  pen.fill();
  pen.beginPath();
  pen.ellipse(-1.8, 2.6, 3.7, 4.2, 0, 0, Math.PI * 2);
  pen.fill();
  pen.fillRect(-3.4, 5.5, 3.2, 4);
  // The scarf that you also wear outside.
  pen.strokeStyle = '#1f8f85';
  pen.lineCap = 'round';
  pen.lineWidth = 2.6;
  pen.beginPath();
  pen.moveTo(-5.4, 9.2);
  pen.quadraticCurveTo(-1.8, 11.2, 1.8, 9.2);
  pen.moveTo(-5, 9.6);
  pen.lineTo(-7.6, 13.4);
  pen.stroke();
  pen.beginPath();
  pen.arc(-1.8, 2.6, 7, 0, Math.PI * 2);
  pen.fillStyle = 'rgba(255, 255, 255, 0.24)';
  pen.fill();
  pen.strokeStyle = '#9a4e30';
  pen.lineWidth = 0.9;
  pen.stroke();
  pen.strokeStyle = 'rgba(255, 255, 255, 0.85)';
  pen.beginPath();
  pen.arc(-1.8, 2.6, 5.4, -1.2, -0.35);
  pen.stroke();
  pen.restore();
}

function paintGlass(pen: Pen): void {
  const { glass } = WINDOW;
  pen.lineCap = 'round';
  pen.strokeStyle = 'rgba(255, 255, 255, 0.62)';
  pen.lineWidth = 1.7;
  for (const [from, to] of [[-0.95, -0.25], [0.02, 0.1]] as const) {
    pen.beginPath();
    pen.arc(0, 0, glass - 2.8, from, to);
    pen.stroke();
  }
  pen.strokeStyle = 'rgba(60, 24, 34, 0.6)';
  pen.lineWidth = 1.2;
  pen.beginPath();
  pen.arc(0, 0, glass, 0, Math.PI * 2);
  pen.stroke();
}
