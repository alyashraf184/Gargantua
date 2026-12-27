import { addTagged } from '../honest';
import { DEPTH, ringInWorld, type DrawTarget } from '../kit';
import { METAL, plate, polygon } from '../props';

const SIZE = { width: 176, height: 78 };
/** The pan, seen a little from above. */
const PAN = { x: 78, y: 32, across: 50, tall: 11 };

/** A fried egg in a pan. The hot rock below it is the stove. */
export const drawFryingPan: DrawTarget = ({ kit, x, y }) => {
  const left = x - PAN.x;
  const top = y - SIZE.height + 8;
  const foot = SIZE.height - 4;

  const rock = polygon([[8, foot], [20, 52], [44, 44], [112, 43], [136, 51], [152, foot]]);
  const rim = new Path2D();
  rim.ellipse(PAN.x, PAN.y, PAN.across, PAN.tall, 0, 0, Math.PI * 2);
  const bowl = new Path2D();
  bowl.moveTo(PAN.x - PAN.across, PAN.y);
  bowl.quadraticCurveTo(PAN.x - 40, 48, PAN.x - 24, 48);
  bowl.lineTo(PAN.x + 24, 48);
  bowl.quadraticCurveTo(PAN.x + 40, 48, PAN.x + PAN.across, PAN.y);
  bowl.closePath();
  const handle = polygon([[PAN.x + PAN.across - 3, 29], [170, 14], [173, 20], [PAN.x + PAN.across - 1, 37]]);
  const outline = new Path2D();
  for (const part of [rock, bowl, rim, handle]) outline.addPath(part);
  addTagged(kit, {
    tag: 'measured',
    x: left,
    y: top,
    ...SIZE,
    depth: DEPTH.targets,
    outline,
    draw: (context) => {
      const stone = context.createLinearGradient(0, 42, 0, foot);
      stone.addColorStop(0, '#e2c9ac');
      stone.addColorStop(0.3, '#b0603f');
      stone.addColorStop(1, '#5a2a2a');
      plate(context, rock, stone);
      // The rock glows a little where the pan stands.
      const heat = context.createRadialGradient(PAN.x, 50, 2, PAN.x, 50, 44);
      heat.addColorStop(0, 'rgba(255, 120, 50, 0.9)');
      heat.addColorStop(1, 'rgba(255, 120, 50, 0)');
      context.save();
      context.clip(rock);
      context.fillStyle = heat;
      context.fillRect(0, 40, SIZE.width, 40);
      context.restore();
      plate(context, handle, METAL.trim);
      plate(context, bowl, '#3b3244');
      plate(context, rim, '#544a60');
      context.save();
      context.clip(rim);
      context.beginPath();
      context.ellipse(PAN.x, PAN.y + 3, PAN.across - 5, PAN.tall - 2, 0, 0, Math.PI * 2);
      context.fillStyle = '#2a2233';
      context.fill();
      context.restore();
    },
  });

  const white = new Path2D();
  white.moveTo(4, 9);
  white.bezierCurveTo(4, 2, 18, 4, 26, 2);
  white.bezierCurveTo(38, 0, 50, 3, 56, 7);
  white.bezierCurveTo(62, 12, 48, 15, 40, 14);
  white.bezierCurveTo(30, 18, 6, 17, 4, 9);
  white.closePath();
  const yolk = new Path2D();
  yolk.moveTo(20, 9);
  yolk.bezierCurveTo(20, -3, 41, -3, 41, 9);
  yolk.quadraticCurveTo(30, 13, 20, 9);
  yolk.closePath();
  const eggShape = new Path2D();
  eggShape.addPath(white, new DOMMatrix().translate(0, 4));
  eggShape.addPath(yolk, new DOMMatrix().translate(0, 4));
  const egg = addTagged(kit, {
    tag: 'measured',
    x: left + PAN.x - 2,
    y: top + PAN.y + 2,
    width: 62,
    height: 24,
    depth: DEPTH.targets + 1,
    outline: eggShape,
    draw: (context) => {
      context.translate(0, 4);
      context.fillStyle = '#fffaf0';
      context.fill(white);
      context.lineWidth = 1.6;
      context.strokeStyle = '#d9a25c';
      context.stroke(white);
      context.fillStyle = '#ffb833';
      context.fill(yolk);
      context.fillStyle = 'rgba(255, 255, 255, 0.85)';
      context.beginPath();
      context.ellipse(27, 3, 4, 1.8, -0.3, 0, Math.PI * 2);
      context.fill();
    },
  }).map((image) => image.setOrigin(0.5, 0.62));

  return {
    ring: ringInWorld(x, y - 40, 66),
    update({ time }, closeness): void {
      // It sizzles more when somebody hungry comes closer.
      const shake = kit.isStill() ? 0 : closeness;
      for (const image of egg) {
        image
          .setX(left + PAN.x - 2 + Math.sin(time * 31) * 0.8 * shake)
          .setScale(1 + Math.sin(time * 17) * 0.015 * shake, 1 + Math.sin(time * 23) * 0.05 * shake);
      }
    },
  };
};
