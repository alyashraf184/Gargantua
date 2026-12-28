import type Phaser from 'phaser';
import { VIEW } from '../../config/tuning';
import type { Bubbles } from '../../data/types';
import { createGlow } from '../glow';
import { HONEST } from '../honest';
import { DEPTH, type ArtKit, type Living, type Moment } from '../kit';
import { Random } from '../random';

/** One picture for all bubbles. Each one is made smaller than this. */
const SIZE = 40;
/** So many bubbles for every 100 pixels of height. */
const CROWD = 5;
const BREATH = { every: 1.7, count: 3, pool: 12, speed: 88, mouth: 36 } as const;

/** A bubble, painted and as a wireframe. */
type Twin = readonly [painted: Phaser.GameObjects.Image, honest: Phaser.GameObjects.Image];

interface Rising {
  twin: Twin;
  /** From -1 at the left side of the stream to 1 at the right. */
  side: number;
  /** Where it is on its way when you arrive, from 0 to 1. */
  start: number;
  speed: number;
  size: number;
  phase: number;
}

interface Column extends Bubbles {
  bottom: number;
  rising: readonly Rising[];
  glow: Phaser.GameObjects.Image;
}

/** Streams of air from the ground, and the small bubbles from the helmet. */
export class BubbleArt implements Living {
  private readonly columns: readonly Column[];
  private readonly breath: { image: Phaser.GameObjects.Image; x: number; y: number; age: number; size: number }[];
  private untilBreath: number = BREATH.every;
  private next = 0;

  constructor(
    private readonly kit: ArtKit,
    glowColor: number,
  ) {
    const { scene, stage, pictures, planet, terrain } = kit;
    const painted = pictures.paint(SIZE, SIZE, paintBubble);
    const honest = pictures.paint(SIZE, SIZE, paintWireBubble);
    const add = (): Twin => [
      stage.addPainted(scene.add.image(0, 0, painted), DEPTH.glowing + 1),
      stage.addHonest(scene.add.image(0, 0, honest), DEPTH.glowing + 1),
    ];
    const random = new Random(`${planet.id} bubbles`);
    this.columns = (planet.layout.sea?.bubbles ?? []).map((bubbles) => {
      const bottom = terrain.groundY(bubbles.x);
      const height = bottom - bubbles.top;
      const glow = createGlow(scene, glowColor, bubbles.x, bottom - height * 0.45)
        .setDisplaySize(bubbles.width * 3.4, height * 1.7);
      return {
        ...bubbles,
        bottom,
        glow: stage.addPainted(glow, DEPTH.glowing),
        rising: Array.from({ length: Math.round((height / 100) * CROWD) }, () => ({
          twin: add(),
          side: random.between(-1, 1),
          start: random.next(),
          speed: random.between(70, 135),
          size: 7 + 19 * random.next() ** 2,
          phase: random.between(0, 6.3),
        })),
      };
    });
    this.breath = Array.from({ length: BREATH.pool }, () => ({
      image: stage.addPainted(scene.add.image(0, 0, painted).setVisible(false), DEPTH.glowing + 1),
      x: 0,
      y: 0,
      age: Infinity,
      size: 0,
    }));
  }

  update(moment: Moment): void {
    for (const column of this.columns) this.rise(column, moment);
    this.breathe(moment);
  }

  private rise({ x, width, top, bottom, rising, glow }: Column, { time, scrollX }: Moment): void {
    const isInView = x > scrollX - 150 && x < scrollX + VIEW.width + 150;
    const isStill = this.kit.isStill();
    glow.setVisible(isInView).setAlpha(isStill ? 0.2 : 0.2 + 0.04 * Math.sin(time * 1.3 + x));
    for (const { twin, side, start, speed, size, phase } of rising) {
      if (isInView) {
        const height = bottom - top;
        const way = isStill ? start : (start + (time * speed) / height) % 1;
        // They start in one spot, spread out, and wobble all the way up.
        const spread = Math.min(1, 0.25 + way * 2.5);
        const wobble = isStill ? 0 : Math.sin(time * 2.3 + phase) * 5;
        const grown = size * (0.55 + 0.45 * way);
        for (const image of twin) {
          image
            .setPosition(x + side * spread * (width / 2 - size / 2) + wobble, bottom - way * (height - grown / 2) - 2)
            .setDisplaySize(grown, grown)
            .setAlpha(Math.min(1, way * 12, (1 - way) * 14) * 0.95);
        }
      }
      for (const image of twin) image.setVisible(isInView);
    }
  }

  /** Everybody under water breathes out now and then. */
  private breathe({ seconds, time, explorer }: Moment): void {
    const { sea = 0 } = this.kit.terrain;
    const mouth = explorer.y - BREATH.mouth;
    if (mouth > sea && !this.kit.isStill()) this.untilBreath -= seconds;
    if (this.untilBreath <= 0) {
      this.untilBreath = BREATH.every * (0.8 + Math.random() * 0.4);
      for (let i = 0; i < BREATH.count; i++) {
        Object.assign(this.breath[this.next], {
          x: explorer.x + 6 - Math.random() * 12,
          y: mouth - i * 5,
          age: -i * 0.13,
          size: 5 + Math.random() * 7,
        });
        this.next = (this.next + 1) % this.breath.length;
      }
    }
    for (const bubble of this.breath) {
      bubble.age += seconds;
      bubble.y -= bubble.age > 0 ? BREATH.speed * seconds : 0;
      const isThere = bubble.age > 0 && bubble.age < 2.6 && bubble.y > sea + 4;
      bubble.image.setVisible(isThere);
      if (!isThere) continue;
      bubble.image
        .setPosition(bubble.x + Math.sin(time * 3 + bubble.size) * 4, bubble.y)
        .setDisplaySize(bubble.size, bubble.size)
        .setAlpha(Math.min(1, (2.6 - bubble.age) * 1.5) * 0.85);
    }
  }
}

function paintBubble(context: CanvasRenderingContext2D): void {
  const middle = SIZE / 2;
  const inside = context.createRadialGradient(middle, middle, middle * 0.4, middle, middle, middle - 2);
  inside.addColorStop(0, 'rgba(206, 246, 255, 0.05)');
  inside.addColorStop(0.75, 'rgba(206, 246, 255, 0.2)');
  inside.addColorStop(1, 'rgba(236, 253, 255, 0.6)');
  context.beginPath();
  context.arc(middle, middle, middle - 2.5, 0, Math.PI * 2);
  context.fillStyle = inside;
  context.fill();
  context.lineWidth = 2;
  context.strokeStyle = 'rgba(240, 254, 255, 0.92)';
  context.stroke();
  // The light of the hole above, mirrored twice.
  context.fillStyle = '#ffffff';
  context.beginPath();
  context.ellipse(middle + 6, middle - 8, 5, 3, 0.7, 0, Math.PI * 2);
  context.fill();
  context.globalAlpha = 0.5;
  context.beginPath();
  context.ellipse(middle - 7, middle + 9, 3.4, 1.8, 0.7, 0, Math.PI * 2);
  context.fill();
}

function paintWireBubble(context: CanvasRenderingContext2D): void {
  context.beginPath();
  context.arc(SIZE / 2, SIZE / 2, SIZE / 2 - 3, 0, Math.PI * 2);
  context.globalAlpha = 0.6;
  context.lineWidth = 2;
  context.strokeStyle = HONEST.net;
  context.stroke();
}
