import type Phaser from 'phaser';
import type { Point } from '../logic/lens';
import { createGlow } from './glow';

const PIECES = 34;
const LENGTH = 230;
const SECONDS = 21;
const ICE = 0xbfe4ff;
const DUST = 0xffd9b0;

/**
 * Now and then, a comet crosses the sky, far away and slowly. Real comets have two tails:
 * a straight one of gas, and a bent one of dust.
 */
export class SkyComet {
  private readonly pen: Phaser.GameObjects.Graphics;
  private readonly head: Phaser.GameObjects.Image;
  private readonly from: Point = { x: 0, y: 0 };
  private readonly to: Point = { x: 0, y: 0 };
  /** Below zero it is still on its way to the edge of the picture. */
  private age = -5;

  /** @param every the longest break between two of them, in seconds */
  constructor(
    scene: Phaser.Scene,
    private readonly every: number,
    private readonly isStill: () => boolean,
    depth: number,
  ) {
    this.pen = scene.add.graphics().setDepth(depth);
    this.head = scene.add.existing(createGlow(scene, ICE)).setDepth(depth).setVisible(false);
    this.choosePath();
  }

  update(seconds: number): void {
    const { pen, head, from, to } = this;
    pen.clear();
    if (!this.isStill()) this.age += seconds;
    if (this.age > SECONDS) this.choosePath();
    const t = this.age / SECONDS;
    head.setVisible(t > 0 && !this.isStill());
    if (!head.visible) return;
    const [dx, dy] = [to.x - from.x, to.y - from.y];
    const length = Math.hypot(dx, dy);
    const [ux, uy] = [dx / length, dy / length];
    const at = { x: from.x + dx * t, y: from.y + dy * t + Math.sin(t * Math.PI) * 60 };
    const light = Math.sin(t * Math.PI) ** 0.5 * 0.8;
    for (let i = 0; i < PIECES; i++) {
      const [a, b] = [i / PIECES, (i + 1) / PIECES];
      const solid = (1 - a) ** 2.2 * light;
      const gas = (s: number): Point => ({ x: at.x - ux * LENGTH * s, y: at.y - uy * LENGTH * s });
      const dust = (s: number): Point => ({
        x: at.x - ux * LENGTH * 0.8 * s - uy * 46 * s * s,
        y: at.y - uy * LENGTH * 0.8 * s + ux * 46 * s * s,
      });
      this.line(gas(a), gas(b), 1.2 + a * 2.2, ICE, solid * 0.5);
      this.line(dust(a), dust(b), 1.6 + a * 8, DUST, solid * 0.16);
    }
    head.setPosition(at.x, at.y).setDisplaySize(26, 26).setAlpha(light);
  }

  private line(from: Point, to: Point, width: number, color: number, solid: number): void {
    this.pen.lineStyle(width, color, solid).lineBetween(from.x, from.y, to.x, to.y);
  }

  private choosePath(): void {
    this.age = -this.every * (0.4 + Math.random() * 0.6);
    const isGoingRight = Math.random() < 0.5;
    const [left, right] = [-260, 1540];
    Object.assign(this.from, { x: isGoingRight ? left : right, y: 40 + Math.random() * 240 });
    Object.assign(this.to, { x: isGoingRight ? right : left, y: 200 + Math.random() * 330 });
  }
}
