import { css, rgb } from '../color';
import { addTagged } from '../honest';
import { DEPTH, ringInWorld, type DrawTarget } from '../kit';
import { Random } from '../random';

/** Half the length of the frozen lake. */
const HALF = 370;
const DEEP = 74;
const ABOVE = 10;

/** A lake of clear ice, with cracks and trapped bubbles. */
export const drawFrozenGround: DrawTarget = ({ kit, x, y }) => {
  const { terrain } = kit;
  const left = x - HALF;
  const top = y - ABOVE;
  const random = new Random('frozen lake');
  /** How deep the ice reaches: thin at the shore, thick in the middle. */
  const bottomAt = (across: number): number =>
    ABOVE + DEEP * (1 - Math.abs(across / HALF - 1) ** 3) * (0.94 + 0.06 * Math.sin(across / 41));

  const outline = new Path2D();
  for (let across = 0; across <= HALF * 2; across += 20) {
    outline.lineTo(across, terrain.groundY(left + across) - top);
  }
  for (let across = HALF * 2; across >= 0; across -= 20) outline.lineTo(across, bottomAt(across));
  outline.closePath();

  const cracks = new Path2D();
  for (let i = 0; i < 17; i++) {
    let at = { x: random.between(50, HALF * 2 - 50), y: ABOVE + 3 };
    cracks.moveTo(at.x, at.y);
    const lean = random.between(-16, 16);
    for (let step = 0; step < 4; step++) {
      at = { x: at.x + lean + random.between(-14, 14), y: at.y + random.between(5, 17) };
      if (at.y > bottomAt(at.x) - 6) break;
      cracks.lineTo(at.x, at.y);
    }
  }

  addTagged(kit, {
    tag: 'theory',
    x: left,
    y: top,
    width: HALF * 2,
    height: DEEP + ABOVE + 10,
    depth: DEPTH.onLand - 1,
    outline,
    draw: (context) => {
      const ice = context.createLinearGradient(0, ABOVE, 0, DEEP + ABOVE);
      ice.addColorStop(0, css(rgb('#e8fbff'), 0.96));
      ice.addColorStop(0.16, css(rgb('#a9e4f4'), 0.9));
      ice.addColorStop(0.6, css(rgb('#4aa3cf'), 0.72));
      ice.addColorStop(1, css(rgb('#245a96'), 0.5));
      context.fillStyle = ice;
      context.fill(outline);

      context.save();
      context.clip(outline);
      // The red star is mirrored as long soft streaks.
      for (let i = 0; i < 9; i++) {
        const width = random.between(40, 190);
        const at = { x: HALF * random.between(1, 1.75) - width / 2, y: ABOVE + 6 + i * 6.5 };
        context.fillStyle = css(rgb('#ff9d84'), 0.3 - i * 0.026);
        context.beginPath();
        context.ellipse(at.x + width / 2, at.y, width / 2, 2.1, 0, 0, Math.PI * 2);
        context.fill();
      }
      for (let i = 0; i < 70; i++) {
        const bubble = { x: random.between(30, HALF * 2 - 30), y: ABOVE + random.between(14, DEEP) };
        context.beginPath();
        context.arc(bubble.x, bubble.y, random.between(0.8, 3), 0, Math.PI * 2);
        context.strokeStyle = css(rgb('#f2fdff'), random.between(0.25, 0.7));
        context.lineWidth = 1;
        context.stroke();
      }
      context.restore();

      context.lineJoin = 'round';
      context.strokeStyle = css(rgb('#f7feff'), 0.85);
      context.lineWidth = 1.5;
      context.stroke(cracks);
      context.strokeStyle = css(rgb('#ffffff'), 0.9);
      context.lineWidth = 2.4;
      context.beginPath();
      for (let across = 14; across <= HALF * 2 - 14; across += 20) {
        context.lineTo(across, terrain.groundY(left + across) - top + 1);
      }
      context.stroke();
    },
  });

  return { ring: ringInWorld(x, y + 6, 62) };
};
