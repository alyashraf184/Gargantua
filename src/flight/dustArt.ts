import type Phaser from 'phaser';
import { css, rgb } from '../art/color';
import { createGlow } from '../art/glow';
import { DEPTH, type PictureKit } from '../art/kit';
import type { Point } from '../logic/lens';

type Kind = 'cloud' | 'crumb' | 'spark';

/** How many of each can fly around at the same time. */
const COUNTS: Readonly<Record<Kind, number>> = { cloud: 60, crumb: 110, spark: 26 };
/** How quickly dust gets slower. In empty space it would fly on forever, but that looks odd. */
const FRICTION = 1.7;

interface Bit {
  image: Phaser.GameObjects.Image;
  x: number;
  y: number;
  vx: number;
  vy: number;
  spin: number;
  /** The size in pixels, at the start and at the end. */
  from: number;
  to: number;
  solid: number;
  seconds: number;
  age: number;
}

type Launch = Omit<Bit, 'image' | 'age'>;

const random = (low: number, high: number): number => low + (high - low) * Math.random();

/** Everything that flies apart: broken rocks, sparks from the hull, and smoke. */
export class DustArt {
  private readonly bits: Readonly<Record<Kind, readonly Bit[]>>;
  private readonly next: Record<Kind, number> = { cloud: 0, crumb: 0, spark: 0 };

  /**
   * @param crumbs pictures of small rocks
   * @param color of the dust
   */
  constructor(
    private readonly kit: PictureKit,
    crumbs: readonly string[],
    color: string,
  ) {
    const { scene, stage, pictures } = kit;
    const cloud = pictures.paintSoft(64, 64, (context) => paintCloud(context, color));
    const make = (kind: Kind, add: (i: number) => Phaser.GameObjects.Image): Bit[] =>
      Array.from({ length: COUNTS[kind] }, (_, i) => ({
        image: stage.addPainted(add(i).setVisible(false), DEPTH.land + (kind === 'cloud' ? 1 : 2)),
        ...{ x: 0, y: 0, vx: 0, vy: 0, spin: 0, from: 0, to: 0, solid: 0, seconds: 1, age: Infinity },
      }));
    this.bits = {
      cloud: make('cloud', () => scene.add.image(0, 0, cloud)),
      crumb: make('crumb', (i) => scene.add.image(0, 0, crumbs[i % crumbs.length])),
      spark: make('spark', () => createGlow(scene, 0xffd9a0)),
    };
  }

  /**
   * A rock turns to dust.
   *
   * @param from the pulse came from here, so the dust flies the other way
   */
  shatter({ x, y }: Point, radius: number, from: Point): void {
    if (this.kit.isStill()) return;
    const away = Math.atan2(y - from.y, x - from.x);
    for (let i = 0; i < 3; i++) {
      const angle = away + random(-0.9, 0.9);
      const speed = random(90, 300);
      this.launch('crumb', {
        ...{ x: x + random(-6, 6), y: y + random(-6, 6) },
        ...{ vx: Math.cos(angle) * speed, vy: Math.sin(angle) * speed, spin: random(-7, 7) },
        ...{ from: radius * random(0.7, 1.2), to: 3, solid: 1, seconds: random(0.6, 1.1) },
      });
    }
    this.launch('cloud', {
      ...{ x, y, vx: Math.cos(away) * 70, vy: Math.sin(away) * 70, spin: random(-1, 1) },
      ...{ from: radius * 2, to: radius * 5.5, solid: 0.55, seconds: random(0.7, 1) },
    });
  }

  /** Something hit the hull. */
  crash({ x, y }: Point): void {
    if (this.kit.isStill()) return;
    for (let i = 0; i < 13; i++) {
      const angle = random(0, Math.PI * 2);
      const speed = random(120, 420);
      this.launch('spark', {
        ...{ x, y, vx: Math.cos(angle) * speed, vy: Math.sin(angle) * speed, spin: 0 },
        ...{ from: random(16, 30), to: 2, solid: 0.95, seconds: random(0.3, 0.6) },
      });
    }
    for (let i = 0; i < 4; i++) {
      this.launch('cloud', {
        ...{ x, y, vx: random(-90, 90), vy: random(-90, 90), spin: random(-1, 1) },
        ...{ from: 22, to: random(60, 90), solid: 0.4, seconds: random(0.5, 0.9) },
      });
    }
  }

  /** A rock went by very closely. A few sparks stay behind. */
  graze({ x, y }: Point): void {
    if (this.kit.isStill()) return;
    for (let i = 0; i < 8; i++) {
      this.launch('spark', {
        ...{ x, y, vx: random(-60, 480), vy: random(-190, 190), spin: 0 },
        ...{ from: random(34, 58), to: 6, solid: 1, seconds: random(0.35, 0.65) },
      });
    }
  }

  /** A little cloud behind a ship that needs a repair. */
  smoke({ x, y }: Point): void {
    if (this.kit.isStill()) return;
    this.launch('cloud', {
      ...{ x, y, vx: random(-30, 10), vy: random(-34, -8), spin: random(-1, 1) },
      ...{ from: 12, to: random(34, 54), solid: 0.42, seconds: random(0.8, 1.2) },
    });
  }

  update(seconds: number): void {
    for (const bits of Object.values(this.bits)) {
      for (const bit of bits) if (bit.age < bit.seconds) move(bit, seconds);
    }
  }

  private launch(kind: Kind, start: Launch): void {
    const bits = this.bits[kind];
    const bit = bits[this.next[kind]];
    this.next[kind] = (this.next[kind] + 1) % bits.length;
    Object.assign(bit, start, { age: 0 });
    move(bit, 0);
  }
}

function move(bit: Bit, seconds: number): void {
  const slower = Math.exp(-FRICTION * seconds);
  bit.age += seconds;
  bit.vx *= slower;
  bit.vy *= slower;
  bit.x += bit.vx * seconds;
  bit.y += bit.vy * seconds;
  const t = Math.min(1, bit.age / bit.seconds);
  const size = bit.from + (bit.to - bit.from) * Math.sqrt(t);
  bit.image
    .setVisible(t < 1)
    .setPosition(bit.x, bit.y)
    .setRotation(bit.spin * bit.age)
    .setDisplaySize(size, size)
    .setAlpha(bit.solid * (1 - t) ** 1.3);
}

function paintCloud(context: CanvasRenderingContext2D, color: string): void {
  const cloud = context.createRadialGradient(32, 32, 0, 32, 32, 32);
  for (const [at, solid] of [[0, 0.85], [0.4, 0.45], [0.75, 0.12], [1, 0]] as const) {
    cloud.addColorStop(at, css(rgb(color), solid));
  }
  context.fillStyle = cloud;
  context.fillRect(0, 0, 64, 64);
}
