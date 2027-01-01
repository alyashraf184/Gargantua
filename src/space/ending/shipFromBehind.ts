import type Phaser from 'phaser';
import { VIEW } from '../../config/tuning';
import { between } from '../../logic/ease';
import type { Point } from '../../logic/lens';

const KEY = 'space-ship-from-behind';
const SIZE = 54;
/** Where your ship is while nobody steers. */
export const YOUR_HEIGHT = VIEW.height * 0.81;
/** At the very end two ships fly away together, and get smaller. */
const LEAVE = { to: { x: 400, y: 420 }, apart: 46, scale: 0.4 };

/** The ship as you see it when it flies away from you: hull, fins, engine. */
function draw(c: CanvasRenderingContext2D): void {
  const center = 50;
  const glow = c.createRadialGradient(center, center, 2, center, center, 46);
  glow.addColorStop(0, 'rgba(255, 170, 100, 0.55)');
  glow.addColorStop(0.4, 'rgba(255, 130, 70, 0.14)');
  glow.addColorStop(1, 'rgba(255, 120, 60, 0)');
  c.fillStyle = glow;
  c.fillRect(0, 0, 100, 100);

  // Three fins, like the legs of a stool.
  c.strokeStyle = '#a84a3d';
  c.lineWidth = 5;
  c.lineCap = 'round';
  for (const turn of [-Math.PI / 2, Math.PI / 6, (Math.PI * 5) / 6]) {
    c.beginPath();
    c.moveTo(center + Math.cos(turn) * 12, center + Math.sin(turn) * 12);
    c.lineTo(center + Math.cos(turn) * 25, center + Math.sin(turn) * 25);
    c.stroke();
  }

  // The round hull. Starlight from ahead catches its rim.
  const hull = c.createRadialGradient(center, center - 5, 2, center, center, 17);
  hull.addColorStop(0, '#5d4654');
  hull.addColorStop(0.72, '#a98a86');
  hull.addColorStop(1, '#ffeeda');
  c.fillStyle = hull;
  c.beginPath();
  c.arc(center, center, 17, 0, Math.PI * 2);
  c.fill();

  const engine = c.createRadialGradient(center, center, 0, center, center, 9);
  engine.addColorStop(0, '#fff6e2');
  engine.addColorStop(0.5, '#ffc27a');
  engine.addColorStop(1, '#d1603f');
  c.fillStyle = engine;
  c.beginPath();
  c.arc(center, center, 8.5, 0, Math.PI * 2);
  c.fill();
}

export class ShipFromBehind {
  private readonly image: Phaser.GameObjects.Image;
  private friend: Phaser.GameObjects.Image | undefined;
  private before: Point = { x: 0, y: 0 };

  constructor(private readonly scene: Phaser.Scene) {
    if (!scene.textures.exists(KEY)) {
      const canvas = scene.textures.createCanvas(KEY, 200, 200);
      canvas?.context.scale(2, 2);
      if (canvas) draw(canvas.context);
      canvas?.refresh();
    }
    this.image = scene.add.image(0, 0, KEY).setDisplaySize(SIZE, SIZE);
    this.follow({ x: 0, y: 0 }, 0, 1);
  }

  /**
   * @param offset  where the ship has steered to
   * @param sway    a slow breathing movement, or 0 to hold still
   */
  follow(offset: Point, sway: number, seconds: number): void {
    const turnSpeed = (offset.x - this.before.x) / Math.max(seconds, 0.001);
    this.before = { ...offset };
    this.image.setPosition(
      VIEW.width / 2 + offset.x * 0.42 + sway * 3,
      YOUR_HEIGHT + offset.y * 0.3 + sway * 2,
    );
    // Lean into the turn, like a bird. The limit keeps it gentle.
    const lean = Math.max(-0.45, Math.min(0.45, turnSpeed / 420));
    this.image.rotation += (lean - this.image.rotation) * Math.min(1, seconds * 4);
  }

  /** Put the ship at a place and keep it straight. The x is measured from the middle. */
  stand(x: number, y: number): void {
    this.image.setPosition(VIEW.width / 2 + x, y).setRotation(0);
  }

  /** 0 hides it, for as long as you are not on board. */
  show(light: number): void {
    this.image.setAlpha(light);
  }

  /** A second ship flies next to this one. From 0, still here, to 1, far away. */
  leaveTogether(share: number, light: number): void {
    this.friend ??= this.scene.add.image(0, 0, KEY);
    const size = SIZE * between(1, LEAVE.scale, share);
    const apart = between(1, LEAVE.scale, share) * LEAVE.apart;
    const x = between(VIEW.width / 2, LEAVE.to.x, share);
    const y = between(YOUR_HEIGHT, LEAVE.to.y, share);
    this.image.setPosition(x - apart, y).setDisplaySize(size, size);
    this.friend.setPosition(x + apart, y).setDisplaySize(size, size).setAlpha(light);
  }

  dispose(): void {
    this.scene.textures.remove(KEY);
  }
}
