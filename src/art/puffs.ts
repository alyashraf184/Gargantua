import type Phaser from 'phaser';
import { css, rgb } from './color';
import { DEPTH, type ArtKit, type Living, type Moment } from './kit';

/** The dust, snow or ash that boots throw up. */
export interface PuffLook {
  color: string;
  /** How far one little cloud spreads, and how long it lasts. */
  size: number;
  seconds: number;
  /** How solid the thickest cloud is. */
  opacity: number;
}

interface Puff {
  image: Phaser.GameObjects.Image;
  x: number;
  y: number;
  speedX: number;
  speedY: number;
  size: number;
  age: number;
}

const COUNT = 24;

/** Little clouds at the feet, when somebody jumps, lands or hurries. */
export class Puffs implements Living {
  private readonly puffs: Puff[];
  private next = 0;

  constructor(
    private readonly kit: ArtKit,
    private readonly look: PuffLook,
  ) {
    const picture = kit.pictures.paint(64, 64, (context) => {
      const cloud = context.createRadialGradient(32, 32, 0, 32, 32, 32);
      for (const [at, solid] of [[0, 0.9], [0.4, 0.5], [0.75, 0.13], [1, 0]] as const) {
        cloud.addColorStop(at, css(rgb(look.color), solid));
      }
      context.fillStyle = cloud;
      context.fillRect(0, 0, 64, 64);
    });
    this.puffs = Array.from({ length: COUNT }, () => ({
      image: kit.stage.addPainted(kit.scene.add.image(0, 0, picture).setVisible(false), DEPTH.explorer + 1),
      x: 0,
      y: 0,
      speedX: 0,
      speedY: 0,
      size: 0,
      age: Infinity,
    }));
  }

  /** @param strength 0 is a tiptoe and 1 a heavy landing. */
  burst(x: number, y: number, strength: number): void {
    if (this.kit.isStill()) return;
    const count = Math.round(3 + strength * 7);
    for (let i = 0; i < count; i++) {
      const puff = this.puffs[this.next];
      this.next = (this.next + 1) % this.puffs.length;
      const side = i % 2 ? 1 : -1;
      const force = (0.35 + Math.random() * 0.65) * (0.4 + strength);
      Object.assign(puff, {
        x: x + side * (4 + Math.random() * 8),
        y: y - 2,
        speedX: side * force * 105,
        speedY: -force * (14 + Math.random() * 30),
        size: this.look.size * (0.5 + Math.random() * 0.7) * (0.6 + strength * 0.6),
        age: -Math.random() * 0.04,
      });
    }
  }

  update({ seconds, gust }: Moment): void {
    for (const puff of this.puffs) {
      if (puff.age === Infinity) continue;
      puff.age += seconds;
      const t = Math.max(0, puff.age / this.look.seconds);
      if (t >= 1) {
        puff.age = Infinity;
        puff.image.setVisible(false);
        continue;
      }
      // Air slows the little cloud down, and then the wind takes it.
      const slow = Math.exp(-4.2 * seconds);
      puff.speedX = puff.speedX * slow + gust * 60 * (1 - slow);
      puff.speedY *= slow;
      puff.x += puff.speedX * seconds;
      puff.y += puff.speedY * seconds;
      const size = puff.size * (0.5 + 0.9 * Math.sqrt(t));
      puff.image
        .setVisible(true)
        .setPosition(puff.x, puff.y)
        .setDisplaySize(size, size * 0.72)
        .setAlpha(this.look.opacity * (1 - t) ** 1.5);
    }
  }
}
