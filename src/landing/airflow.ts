import Phaser from 'phaser';
import { DETAIL, paintTexture, type Pen } from '../art/paintTexture';
import { Random } from '../art/random';
import { VIEW } from '../config/tuning';
import type { LandingLook } from './looks';
import { Noise } from './noise';

const WISP = { width: 420, height: 60, originX: 210, originY: 30 };
const MOTE = { width: 12, height: 12, originX: 6, originY: 6 };
/** Motes live in a box a little larger than the view, and come back in on the other side. */
const BOX = { width: 1560, height: 880 };

interface Mote {
  image: Phaser.GameObjects.Image;
  x: number;
  y: number;
  nearness: number;
  size: number;
  phase: number;
}

/**
 * Thin clouds and tiny specks in the air. In an empty sky you cannot feel how
 * fast you are falling. These drift past and tell you.
 */
export class Airflow {
  private readonly wisps: Phaser.GameObjects.Image[] = [];
  private readonly motes: Mote[] = [];
  private seconds = 0;

  constructor(
    scene: Phaser.Scene,
    private readonly look: LandingLook,
    skyHeight: number,
  ) {
    const random = new Random(look.seed + 77);
    const { wisps } = look;
    const wispKey = paintTexture(scene, 'landing-wisp', WISP, paintWisp);
    for (let height = 330; wisps && height < skyHeight + 300; height += 90 + random.next() * 70) {
      const isInFront = random.next() > 0.72;
      const wisp = scene.add
        .image((random.next() - 0.5) * 2200, -height, wispKey)
        .setScale((0.9 + random.next() * 1.1) * (isInFront ? 1.5 : 1) / DETAIL)
        .setTint(wisps.color)
        .setAlpha(wisps.alpha * (0.5 + random.next() * 0.8) * (isInFront ? 0.6 : 1))
        .setFlipX(random.next() > 0.5)
        .setDepth(isInFront ? 2 : 0);
      this.wisps.push(wisp);
    }

    const moteKey = paintTexture(scene, 'landing-mote', MOTE, paintMote);
    for (let i = 0; i < 54; i++) {
      const nearness = 0.55 + random.next() * 0.8;
      const image = scene.add
        .image(0, 0, moteKey)
        .setTint(look.motes.color)
        .setBlendMode(Phaser.BlendModes.ADD)
        .setScrollFactor(0)
        .setDepth(nearness > 1 ? 2 : 0);
      const place = { x: random.next() * BOX.width, y: random.next() * BOX.height };
      this.motes.push({ image, ...place, nearness, size: 0.2 + nearness * 0.24, phase: random.next() * 7 });
    }
  }

  /** @param climb and side say where the view is, fallSpeed stretches the specks. */
  update(view: { climb: number; side: number; fallSpeed: number; calm: boolean }, seconds: number): void {
    this.seconds += seconds;
    for (const wisp of this.wisps) {
      wisp.x = wrap(wisp.x + seconds * 9 + 1300, 2600) - 1300;
    }
    const { rise, sway } = this.look.motes;
    for (const { image, x, y, nearness, size, phase } of this.motes) {
      image.setVisible(!view.calm);
      if (view.calm) continue;
      const drift = Math.sin(this.seconds * 0.7 + phase) * sway;
      image.setPosition(
        wrap(x - view.side * nearness + drift, BOX.width) - (BOX.width - VIEW.width) / 2,
        wrap(y + view.climb * nearness - rise * this.seconds, BOX.height) - (BOX.height - VIEW.height) / 2,
      );
      const stretch = 1 + Math.min(5, Math.abs(view.fallSpeed) * 0.014 * nearness);
      const twinkle = 0.55 + 0.45 * Math.sin(this.seconds * 1.7 + phase * 3);
      image.setScale(size / DETAIL, (size * stretch) / DETAIL).setAlpha((0.65 * twinkle) / Math.sqrt(stretch));
    }
  }
}

function wrap(value: number, length: number): number {
  return ((value % length) + length) % length;
}

function paintMote(pen: Pen): void {
  const glow = pen.createRadialGradient(0, 0, 0, 0, 0, 6);
  glow.addColorStop(0, 'rgba(255, 255, 255, 1)');
  glow.addColorStop(0.3, 'rgba(255, 255, 255, 0.7)');
  glow.addColorStop(1, 'rgba(255, 255, 255, 0)');
  pen.fillStyle = glow;
  pen.fillRect(-6, -6, 12, 12);
}

/** A long thin cloud, made of a few fine threads. */
function paintWisp(pen: Pen): void {
  const { width, height } = pen.canvas;
  const image = pen.createImageData(width, height);
  const noise = new Noise(5);
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const along = (x / width) * 2 - 1;
      const bend = noise.at(x * 0.006, 3) * 0.42;
      const across = (y / height) * 2 - 1 - bend;
      const body = Math.exp(-((across / (0.16 + 0.1 * noise.at(x * 0.011, 9))) ** 2));
      const threads = 0.62 + 0.38 * noise.at(x * 0.008, y * 0.16);
      const ends = (1 - along ** 2) ** 1.6;
      image.data.set([255, 255, 255, 255 * body * threads * ends], (y * width + x) * 4);
    }
  }
  pen.putImageData(image, 0, 0);
}
