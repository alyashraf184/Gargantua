import { relativeGravity } from '../../logic/gravity';
import { addTagged } from '../honest';
import { DEPTH, ringInWorld, type DrawTarget } from '../kit';
import { METAL, plate, polygon, rod } from '../props';

const SIZE = { width: 132, height: 128 };
const DIAL = { x: 28, y: 36, radius: 25 };
/** What the scale would show at home, in kilograms. */
const AT_HOME = 60;
/** The whole way around the dial. */
const FULL = 120;

const angleOf = (kilograms: number): number => (kilograms / FULL) * Math.PI * 2 - Math.PI / 2;

/**
 * A bathroom scale for explorers. A little house marks what somebody weighs at
 * home. The needle moves as soon as you step on, and stops right next to it.
 */
export const drawScale: DrawTarget = ({ kit, x, y }) => {
  const { massEarths, radiusEarths } = kit.planet;
  const here = AT_HOME * relativeGravity(massEarths.value, radiusEarths.value);
  const left = x - SIZE.width / 2;
  const top = y - SIZE.height + 6;

  const step = new Path2D();
  step.roundRect(16, 106, 100, 14, 6);
  const post = polygon([[DIAL.x, DIAL.y], [DIAL.x, 108]], false);
  const face = new Path2D();
  face.arc(DIAL.x, DIAL.y, DIAL.radius, 0, Math.PI * 2);
  const outline = new Path2D();
  for (const part of [step, post, face]) outline.addPath(part);
  addTagged(kit, {
    tag: 'measured',
    x: left,
    y: top,
    ...SIZE,
    depth: DEPTH.targets,
    outline,
    draw: (context) => {
      rod(context, { x: DIAL.x, y: 58 }, { x: DIAL.x, y: 108 }, 6, METAL.shade);
      const shell = context.createLinearGradient(0, 106, 0, 120);
      shell.addColorStop(0, METAL.shell);
      shell.addColorStop(1, METAL.shade);
      plate(context, step, shell);
      context.fillStyle = METAL.dark;
      for (let at = 50; at < 108; at += 9) context.fillRect(at, 110, 4, 6);
      plate(context, face, '#fffaf0');
      paintMarks(context);
    },
  });

  const needle = polygon([[0, 4], [18, 1], [18, 7]]);
  const hand = addTagged(kit, {
    tag: 'measured',
    x: left + DIAL.x,
    y: top + DIAL.y,
    width: 20,
    height: 8,
    depth: DEPTH.targets + 1,
    outline: needle,
    draw: (context) => {
      context.fillStyle = '#b3261e';
      context.beginPath();
      context.moveTo(0, 1.4);
      context.lineTo(18, 4);
      context.lineTo(0, 6.6);
      context.fill();
    },
  }).map((image) => image.setOrigin(0, 0.5));

  let shown = 0;
  let speed = 0;
  return {
    ring: ringInWorld(x - 10, y - 62, 72),
    update({ seconds, explorer }): void {
      const isOnIt = Math.abs(explorer.x - x) < 56 && Math.abs(explorer.y - y) < 20;
      const goal = isOnIt ? here : 0;
      if (kit.isStill()) {
        shown = goal;
      } else {
        // A soft spring: it swings a little too far, and then calms down.
        speed += ((goal - shown) * 60 - speed * 7) * Math.min(0.05, seconds);
        shown += speed * Math.min(0.05, seconds);
      }
      for (const image of hand) image.setRotation(angleOf(shown));
    },
  };
};

/** A mark for every ten kilograms, and the little house. */
function paintMarks(context: CanvasRenderingContext2D): void {
  const { x, y, radius } = DIAL;
  context.strokeStyle = METAL.dark;
  for (let kilograms = 0; kilograms < FULL; kilograms += 10) {
    const angle = angleOf(kilograms);
    const from = radius * (kilograms % 30 === 0 ? 0.72 : 0.82);
    context.lineWidth = kilograms % 30 === 0 ? 2.2 : 1.3;
    context.beginPath();
    context.moveTo(x + Math.cos(angle) * from, y + Math.sin(angle) * from);
    context.lineTo(x + Math.cos(angle) * radius * 0.94, y + Math.sin(angle) * radius * 0.94);
    context.stroke();
  }
  const angle = angleOf(AT_HOME);
  context.save();
  context.translate(x + Math.cos(angle) * radius * 0.56, y + Math.sin(angle) * radius * 0.56);
  context.fillStyle = '#2f6fa8';
  context.fill(polygon([[-6, 0], [0, -6], [6, 0], [4, 0], [4, 5], [-4, 5], [-4, 0]]));
  context.restore();
}
