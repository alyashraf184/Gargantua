import type Phaser from 'phaser';
import { createGlow } from '../glow';
import { DEPTH, type ArtKit, type Living, type Moment } from '../kit';
import type { Puffs } from '../puffs';
import { Figure } from './figure';

const FLAME = { width: 26, height: 50 };
/** The jetpack sits on the back, this far from the middle and above the feet. */
const PACK = { x: 11, y: 20 };
const SECONDS_PER_PUFF = 0.07;
/** Closer to the ground than this, the flames blow up dust. */
const DUSTY = 130;

/** The flames of the jetpack, and the dust they blow up. */
export class JetArt implements Living {
  private readonly flame: Figure;
  private readonly glow: Phaser.GameObjects.Image;
  /** 0 is off, 1 burns fully. */
  private power = 0;
  private untilPuff = 0;

  /** @param look asked in every frame: is it on, and where does the explorer look? */
  constructor(
    private readonly kit: ArtKit,
    private readonly puffs: Puffs,
    private readonly look: () => { isOn: boolean; facing: -1 | 1 },
  ) {
    this.flame = addFlame(kit);
    this.glow = kit.stage.addPainted(createGlow(kit.scene, 0xffb35c).setVisible(false), DEPTH.explorer - 1);
  }

  update({ seconds, time, explorer }: Moment): void {
    const { isOn, facing } = this.look();
    this.power += (Number(isOn) - this.power) * (1 - Math.exp(-18 * seconds));
    const isGone = this.power < 0.03;
    this.glow.setVisible(!isGone);
    if (isGone) return this.flame.hide();

    const x = explorer.x - facing * PACK.x;
    const y = explorer.y - PACK.y;
    const flicker = this.kit.isStill() ? 1 : 0.88 + 0.12 * Math.sin(time * 61) + 0.08 * Math.sin(time * 97);
    this.flame.place({ x, y, scaleX: 0.7 + 0.3 * this.power, scaleY: this.power * flicker });
    this.glow.setPosition(x, y + 14).setDisplaySize(130 * flicker, 130 * flicker).setAlpha(0.6 * this.power);

    this.untilPuff -= seconds;
    const ground = this.kit.terrain.groundY(x);
    if (!isOn || this.untilPuff > 0 || ground - explorer.y > DUSTY) return;
    this.untilPuff = SECONDS_PER_PUFF;
    this.puffs.burst(x, ground, 0.05);
  }
}

/** Three flames inside each other: orange, yellow and nearly white. */
function addFlame(kit: ArtKit): Figure {
  const { width, height } = FLAME;
  const shape = (share: number): Path2D => {
    const half = (width / 2 - 2) * share;
    const middle = width / 2;
    const tip = 4 + (height - 8) * share;
    const path = new Path2D();
    path.moveTo(middle - half * 0.55, 3);
    path.bezierCurveTo(middle - half * 1.3, tip * 0.35, middle - half * 0.5, tip * 0.7, middle, tip);
    path.bezierCurveTo(middle + half * 0.5, tip * 0.7, middle + half * 1.3, tip * 0.35, middle + half * 0.55, 3);
    path.closePath();
    return path;
  };
  return new Figure(kit, {
    width,
    height,
    pivot: { x: width / 2, y: 3 },
    depth: DEPTH.explorer - 1,
    outline: shape(1),
    net: shape(0.6),
    draw: (context) => {
      for (const [share, color] of [[1, '#e2572b'], [0.72, '#ffb347'], [0.42, '#fff3cf']] as const) {
        context.fillStyle = color;
        context.fill(shape(share));
      }
    },
  });
}
