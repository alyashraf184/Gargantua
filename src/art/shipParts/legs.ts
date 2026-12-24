import type { Pen } from '../paintTexture';
import { fade, KIT, outline, TEAL } from './colors';
import { LEGS } from './shape';

/** The upper, wide half of a leg. The rod below slides into it. */
export function paintSleeve(pen: Pen): void {
  pen.beginPath();
  pen.roundRect(-4, 0, 8, LEGS.sleeve, 3.5);
  pen.fillStyle = fade(pen.createLinearGradient(-4, 0, 4, 0), [
    [0, '#94798a'], [0.45, KIT.shade], [0.75, '#fff8ea'], [1, KIT.white],
  ]);
  pen.fill();
  outline(pen);
  pen.fillStyle = KIT.trim;
  pen.fillRect(-3.6, LEGS.sleeve - 4.5, 7.2, 2.2);
}

export function paintRod(pen: Pen): void {
  pen.beginPath();
  pen.roundRect(-2.3, -LEGS.rod, 4.6, LEGS.rod, 2);
  pen.fillStyle = fade(pen.createLinearGradient(-2.3, 0, 2.3, 0), [
    [0, '#5f4560'], [0.6, '#cbb3bb'], [1, '#83687c'],
  ]);
  pen.fill();
  outline(pen, 0.9);
}

/** A soft round foot. (0, 0) is where it touches the ground. */
export function paintFoot(pen: Pen): void {
  pen.beginPath();
  pen.moveTo(-11.5, 0);
  pen.bezierCurveTo(-12.5, -5, -5, -8.5, 0, -8.5);
  pen.bezierCurveTo(5, -8.5, 12.5, -5, 11.5, 0);
  pen.quadraticCurveTo(0, 2.6, -11.5, 0);
  pen.closePath();
  pen.fillStyle = fade(pen.createLinearGradient(-12, 0, 12, 0), TEAL);
  pen.fill();
  outline(pen);
  pen.beginPath();
  pen.moveTo(-9.5, -3);
  pen.quadraticCurveTo(0, -0.6, 9.5, -3);
  pen.strokeStyle = 'rgba(214, 246, 232, 0.5)';
  pen.lineWidth = 0.8;
  pen.stroke();
}
