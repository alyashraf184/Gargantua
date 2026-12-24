import type { Pen } from '../paintTexture';
import { BRASS, fade, KIT, outline, TEAL } from './colors';
import { NOZZLE_Y, traceBell, traceBody, tracePod } from './shape';

/** The painted hull: warm cream, teal and apricot, lit from the right. */
export function paintHull(pen: Pen): void {
  paintAntenna(pen);
  paintPod(pen, -1);
  paintPod(pen, 1);
  paintBell(pen);
  paintBody(pen);
}

function paintAntenna(pen: Pen): void {
  pen.lineCap = 'round';
  pen.beginPath();
  pen.moveTo(0, -38);
  pen.quadraticCurveTo(1, -50, 9, -58);
  pen.strokeStyle = KIT.outline;
  pen.lineWidth = 3;
  pen.stroke();
  pen.strokeStyle = KIT.shade;
  pen.lineWidth = 1.2;
  pen.stroke();

  pen.beginPath();
  pen.arc(9.5, -60, 3.6, 0, Math.PI * 2);
  pen.fillStyle = fade(pen.createRadialGradient(10.5, -61, 0.3, 9.5, -60, 3.8), [
    [0, '#ffffff'], [0.45, KIT.lamp], [1, '#3fa99c'],
  ]);
  pen.fill();

  // A small round lid that the antenna grows out of.
  pen.beginPath();
  pen.ellipse(0, -35.5, 8.5, 4, 0, 0, Math.PI * 2);
  pen.fillStyle = fade(pen.createLinearGradient(-8.5, 0, 8.5, 0), BRASS);
  pen.fill();
  outline(pen);
}

function paintPod(pen: Pen, side: -1 | 1): void {
  const left = side * 40 - 7.5;
  // The little nozzle below it.
  pen.fillStyle = '#4a2f48';
  pen.beginPath();
  pen.roundRect(left + 3.5, 16, 8, 6, 2);
  pen.fill();

  tracePod(pen, side);
  pen.fillStyle = fade(pen.createLinearGradient(left, 0, left + 15, 0), [
    [0, '#94798a'], [0.35, KIT.shade], [0.72, '#fff8ea'], [1, KIT.white],
  ]);
  pen.fill();
  pen.save();
  pen.clip();
  pen.fillStyle = fade(pen.createLinearGradient(left, 0, left + 15, 0), TEAL);
  pen.beginPath();
  pen.ellipse(side * 40, -4, 9, 9, 0, 0, Math.PI * 2);
  pen.fill();
  pen.restore();
  tracePod(pen, side);
  outline(pen);
}

function paintBell(pen: Pen): void {
  traceBell(pen);
  pen.fillStyle = fade(pen.createLinearGradient(-12, 0, 12, 0), BRASS);
  pen.fill();
  outline(pen);
  pen.beginPath();
  pen.ellipse(0, NOZZLE_Y, 11.5, 2.6, 0, 0, Math.PI * 2);
  pen.fillStyle = KIT.outline;
  pen.fill();
}

/** A line around the body, bent as if the body were round. */
function traceBelt(pen: Pen, y: number, sag: number): void {
  pen.moveTo(-42, y - sag);
  pen.quadraticCurveTo(0, y + sag, 42, y - sag);
}

function paintBody(pen: Pen): void {
  traceBody(pen);
  pen.fillStyle = fade(pen.createRadialGradient(15, -13, 3, 4, -2, 47), [
    [0, '#fffdf6'], [0.34, KIT.white], [0.6, '#e2cfc2'], [0.8, KIT.shade], [1, '#7d6280'],
  ]);
  pen.fill();

  pen.save();
  pen.clip();
  paintCap(pen);
  paintBelt(pen);
  paintPatch(pen);
  // Darker toward the ground, so the ball feels round and heavy.
  pen.fillStyle = fade(pen.createLinearGradient(0, 8, 0, 32), [
    [0, 'rgba(74, 38, 72, 0)'], [1, 'rgba(74, 38, 72, 0.5)'],
  ]);
  pen.fillRect(-40, 8, 80, 26);
  pen.restore();

  traceBody(pen);
  outline(pen, 1.4);
}

/** The teal cap, with fine wavy bands like polished agate. */
function paintCap(pen: Pen): void {
  pen.beginPath();
  traceBelt(pen, -23.5, 3.5);
  pen.lineTo(42, -40);
  pen.lineTo(-42, -40);
  pen.closePath();
  pen.fillStyle = fade(pen.createLinearGradient(-30, 0, 30, 0), TEAL);
  pen.fill();
  const bands: [number, string, number][] = [
    [-32, 'rgba(214, 246, 232, 0.5)', 0.7],
    [-29.6, 'rgba(16, 58, 72, 0.4)', 1.3],
    [-27.4, 'rgba(214, 246, 232, 0.35)', 0.6],
  ];
  for (const [y, color, width] of bands) {
    pen.beginPath();
    traceBelt(pen, y, 3);
    pen.strokeStyle = color;
    pen.lineWidth = width;
    pen.stroke();
  }
  pen.beginPath();
  traceBelt(pen, -23.5, 3.5);
  pen.strokeStyle = KIT.trim;
  pen.lineWidth = 1.5;
  pen.stroke();
}

function paintBelt(pen: Pen): void {
  const lines: [number, string, number][] = [
    [25.4, KIT.trim, 3.4],
    [22.9, KIT.outline, 0.7],
    [27.9, KIT.outline, 0.7],
  ];
  for (const [y, color, width] of lines) {
    pen.beginPath();
    traceBelt(pen, y, 3.5);
    pen.strokeStyle = color;
    pen.lineWidth = width;
    pen.stroke();
  }
}

/** Somebody mended this ship once, with care. */
function paintPatch(pen: Pen): void {
  pen.save();
  pen.translate(-28, 9);
  pen.rotate(-0.22);
  pen.fillStyle = '#f0b878';
  pen.beginPath();
  pen.roundRect(-4.6, -4, 9.2, 8, 1.6);
  pen.fill();
  pen.strokeStyle = '#8a4e36';
  pen.lineWidth = 0.8;
  pen.setLineDash([1.7, 1.3]);
  pen.stroke();
  pen.restore();
}
