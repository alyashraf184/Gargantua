import type Phaser from 'phaser';
import { DEPTH, type ArtKit, type Moment, type ScreenSpot } from '../art/kit';
import { onScreen } from '../view';

const LIGHT = 0x9ff5e6;
/** Where the scanner is, seen from between the boots. */
const SCANNER = { x: 21, y: 33 };
/** A line of light goes up and down this many times per second. */
const SWEEPS = 0.85;

/**
 * The light of the scanner. It opens like a fan, from the hand to the thing that
 * you read, and one bright line looks at it from top to bottom.
 */
export class ScanLight {
  private readonly pen: Phaser.GameObjects.Graphics;
  private strength = 0;
  private spot: ScreenSpot = { x: 0, y: 0, radius: 40 };
  private time = 0;

  constructor(private readonly kit: ArtKit) {
    this.pen = kit.scene.add.graphics().setScrollFactor(0).setDepth(DEPTH.marks - 1).setBlendMode('ADD');
  }

  /** @param spot what is being read right now, if anything is */
  update(moment: Moment, spot: ScreenSpot | undefined): void {
    const { pen } = this;
    const { seconds, explorer } = moment;
    if (spot) this.spot = spot;
    this.strength += (Number(spot !== undefined) - this.strength) * (1 - Math.exp(-12 * seconds));
    pen.clear();
    if (this.strength < 0.02) return void (this.time = 0);
    this.time += seconds;
    const { strength } = this;
    const { x, y } = this.spot;
    const radius = this.spot.radius * 0.94;
    const hand = onScreen(moment, explorer.x + (explorer.facing ?? 1) * SCANNER.x, explorer.y - SCANNER.y);

    const away = Math.hypot(x - hand.x, y - hand.y);
    // Whoever stands right inside of the ring only needs the line.
    if (away > radius * 1.05) {
      const way = Math.atan2(y - hand.y, x - hand.x);
      const opens = Math.asin(radius / away);
      const edge = Math.sqrt(away ** 2 - radius ** 2);
      const at = (angle: number): [number, number] => [hand.x + Math.cos(angle) * edge, hand.y + Math.sin(angle) * edge];
      const [ax, ay] = at(way - opens);
      const [bx, by] = at(way + opens);
      pen.fillGradientStyle(LIGHT, LIGHT, LIGHT, LIGHT, 0.34 * strength, 0.05 * strength, 0.05 * strength, 0);
      pen.fillTriangle(hand.x, hand.y, ax, ay, bx, by);
    }
    pen.fillStyle(LIGHT, 0.06 * strength);
    pen.fillCircle(x, y, radius);

    const sweep = this.kit.isStill() ? 0 : Math.cos(this.time * SWEEPS * Math.PI * 2);
    const height = -sweep * radius * 0.9;
    const half = Math.sqrt(Math.max(0, radius ** 2 - height ** 2));
    for (const [thick, alpha] of [[13, 0.1], [5, 0.26], [1.6, 0.9]] as const) {
      pen.lineStyle(thick, LIGHT, alpha * strength);
      pen.lineBetween(x - half, y + height, x + half, y + height);
    }
  }
}
