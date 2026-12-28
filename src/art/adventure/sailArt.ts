import type Phaser from 'phaser';
import type { SailPlan } from '../../data/adventure';
import type { Sail } from '../../logic/adventure/sail';
import { createGlow } from '../glow';
import { DEPTH, type ArtKit, type Living, type Moment, type ScreenSpot } from '../kit';
import { polygon } from '../props';
import { Figure } from './figure';
import { MovingShade } from './movingShade';

/** The sail is this many times as wide as the star behind it. */
const COVERS = 1.5;
const SIZE = 420;
/** The light around it, seen from the shade: only the outer glow of the star is left. */
const RIM = 0xff9a5c;

/**
 * The big sail. It flies so high that you see it right in front of the star, but
 * only from inside its shadow. Whoever walks out of the shadow sees the star come
 * out from behind it. That is how shadows work in real life, too.
 */
export class SailArt implements Living {
  private readonly foil: Figure;
  private readonly rim: Phaser.GameObjects.Image;
  private readonly shade: MovingShade;
  /** 0 is folded, 1 is wide open. */
  private open = 0;
  /** Where it was seen last, compared with the star. */
  private aside = 0;

  constructor(
    private readonly kit: ArtKit,
    private readonly sail: Sail,
    private readonly plan: SailPlan,
    private readonly star: () => ScreenSpot,
  ) {
    this.rim = kit.stage.addPainted(createGlow(kit.scene, RIM).setScrollFactor(0), DEPTH.skyObjects + 2);
    this.foil = addFoil(kit);
    this.shade = new MovingShade(kit);
  }

  update({ seconds, time, scrollX, scrollY, explorer }: Moment): void {
    const { shade } = this.sail;
    const isStill = this.kit.isStill();
    const goal = shade ? 1 : 0;
    this.open += (goal - this.open) * (isStill ? 1 : 1 - Math.exp(-2.2 * seconds));
    const isThere = this.open > 0.02;
    this.rim.setVisible(isThere);
    if (!isThere) {
      this.foil.hide();
      this.shade.hide();
      return;
    }
    const star = this.star();
    const width = star.radius * 2 * COVERS;
    if (shade) {
      const middle = (shade.from + shade.to) / 2;
      // At the end of the shadow, half of the star comes out from behind the sail.
      this.aside = ((middle - explorer.x) / (this.plan.width / 2)) * (width / 2);
      this.shade.show(shade, this.open);
    } else this.shade.hide();
    const bob = isStill ? 0 : Math.sin(time * 0.9) * 4;
    const x = star.x + this.aside;
    const y = star.y + bob;
    const scale = (width / SIZE) * this.open;
    const turn = 0.12 + (isStill ? 0 : Math.sin(time * 0.5) * 0.04) + (1 - this.open) * 2;
    this.foil.place({ x: x + scrollX, y: y + scrollY, turn, scaleX: scale, scaleY: scale });
    const hidden = Math.max(0, 1 - Math.abs(this.aside) / width);
    this.rim
      .setPosition(star.x, star.y)
      .setDisplaySize(width * 2.1, width * 2.1)
      .setAlpha(0.75 * this.open * hidden);
  }
}

/** Shiny, thin foil on a cross of four rods. */
function addFoil(kit: ArtKit): Figure {
  const middle = SIZE / 2;
  const half = middle - 8;
  const corners = [0, 1, 2, 3].map((i): [number, number] => {
    const angle = (i / 4) * Math.PI * 2 - Math.PI / 4;
    return [middle + Math.cos(angle) * half * 1.36, middle + Math.sin(angle) * half * 1.36];
  });
  /** The edges are pulled in a little between the corners, like on a real sail. */
  const sheet = (share: number): Path2D => {
    const path = new Path2D();
    const at = ([x, y]: [number, number]): [number, number] => [middle + (x - middle) * share, middle + (y - middle) * share];
    path.moveTo(...at(corners[0]));
    corners.forEach((corner, i) => {
      const next = corners[(i + 1) % 4];
      const between: [number, number] = [middle + (corner[0] + next[0] - 2 * middle) * 0.44, middle + (corner[1] + next[1] - 2 * middle) * 0.44];
      path.quadraticCurveTo(...at(between), ...at(next));
    });
    path.closePath();
    return path;
  };
  const rods = new Path2D();
  for (const i of [0, 1]) rods.addPath(polygon([corners[i], corners[i + 2]], false));
  const folds = new Path2D();
  for (const share of [0.78, 0.56, 0.34]) folds.addPath(sheet(share));
  return new Figure(kit, {
    width: SIZE,
    height: SIZE,
    depth: DEPTH.skyObjects + 3,
    outline: sheet(1),
    net: folds,
    // In Reality View it is no protection at all, and you can see that.
    isHollow: true,
    draw: (context) => {
      // We look at its dark side. The other one faces the star.
      const foil = context.createRadialGradient(middle, middle, 10, middle, middle, SIZE * 0.68);
      foil.addColorStop(0, '#2c2036');
      foil.addColorStop(0.7, '#3b2a44');
      foil.addColorStop(1, '#5a3c4c');
      context.fillStyle = foil;
      context.fill(sheet(1));
      context.lineWidth = 1.6;
      context.strokeStyle = 'rgba(255, 190, 140, 0.35)';
      context.stroke(folds);
      context.lineWidth = 6;
      context.lineCap = 'round';
      context.strokeStyle = '#c3aeab';
      context.stroke(rods);
      context.lineWidth = 3.5;
      context.strokeStyle = '#ffd2a4';
      context.stroke(sheet(1));
      context.fillStyle = '#e79a4b';
      context.beginPath();
      context.arc(middle, middle, 13, 0, Math.PI * 2);
      context.fill();
    },
  });
}
