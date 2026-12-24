import Phaser from 'phaser';
import { DEPTH, type ArtKit, type ScreenSpot } from '../art/kit';

const LIGHT = 0xfff4dc;
const SHADOW = 0x140d1e;
const TOP = -Math.PI / 2;

/**
 * The ring around something you can scan. It is part of the controls and not of
 * the world, so it looks the same in Reality View.
 */
export class ScanRing {
  private readonly pen: Phaser.GameObjects.Graphics;
  private visibility = 0;
  private spot: ScreenSpot = { x: 0, y: 0, radius: 40 };
  /** Runs from 1 to 0 after a finished scan, while a circle spreads out. */
  private echo = 0;

  constructor(private readonly kit: ArtKit) {
    this.pen = kit.scene.add.graphics().setScrollFactor(0).setDepth(DEPTH.marks);
  }

  /** Call once when a scan is complete. */
  celebrate(): void {
    this.echo = 1;
  }

  /**
   * @param spot where to draw, or undefined if nothing is within reach
   * @param progress how full the ring is, from 0 to 1
   */
  update(seconds: number, time: number, spot: ScreenSpot | undefined, progress: number): void {
    if (spot) this.spot = spot;
    const goal = spot ? 1 : 0;
    this.visibility += (goal - this.visibility) * Math.min(1, seconds * 10);
    this.echo = Math.max(0, this.echo - seconds * 1.6);

    const { pen } = this;
    pen.clear();
    if (this.visibility > 0.01) this.drawRing(time, progress);
    if (this.echo > 0) this.drawEcho();
  }

  private drawRing(time: number, progress: number): void {
    const { pen, visibility } = this;
    const { x, y } = this.spot;
    // It settles into place from slightly further out.
    const radius = this.spot.radius * (1.14 - 0.14 * visibility);
    const turn = this.kit.isStill() ? 0 : time * 0.12;

    const dashes = Math.max(16, Math.round(radius / 4.5));
    const dash = Phaser.Math.TAU / dashes;
    for (let i = 0; i < dashes; i++) {
      const from = turn + i * dash;
      this.arc(from, from + dash * 0.5, radius, 5, SHADOW, 0.45 * visibility);
      this.arc(from, from + dash * 0.5, radius, 2, LIGHT, 0.85 * visibility);
    }
    if (progress <= 0) return;

    const end = TOP + progress * Phaser.Math.TAU;
    this.arc(TOP, end, radius, 15, LIGHT, 0.14 * visibility);
    this.arc(TOP, end, radius, 9, SHADOW, 0.6 * visibility);
    this.arc(TOP, end, radius, 6, LIGHT, visibility);
    pen.fillStyle(LIGHT, visibility);
    pen.fillCircle(x, y - radius, 3);
    pen.fillCircle(x + Math.cos(end) * radius, y + Math.sin(end) * radius, 5.5);
  }

  private drawEcho(): void {
    const { x, y, radius } = this.spot;
    const spread = this.kit.isStill() ? 0 : (1 - this.echo) ** 0.5 * 70;
    this.pen.lineStyle(1 + this.echo * 5, LIGHT, this.echo * 0.8);
    this.pen.strokeCircle(x, y, radius + spread);
  }

  private arc(
    from: number,
    to: number,
    radius: number,
    width: number,
    color: number,
    opacity: number,
  ): void {
    this.pen.lineStyle(width, color, opacity);
    this.pen.beginPath();
    this.pen.arc(this.spot.x, this.spot.y, radius, from, to);
    this.pen.strokePath();
  }
}
