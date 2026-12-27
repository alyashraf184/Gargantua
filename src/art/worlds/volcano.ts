import type Phaser from 'phaser';
import { VIEW } from '../../config/tuning';
import type { Agate } from '../agate';
import { css, rgb } from '../color';
import { areaAround, type Point } from '../field';
import { createGlow } from '../glow';
import { HONEST, addTagged } from '../honest';
import { DEPTH, type ArtKit, type Moment, type VolcanoArt } from '../kit';
import { paintStone } from '../land';
import { polygon } from '../props';
import { Random } from '../random';

/** It is far away, so it hardly moves while you walk. */
const CLOSENESS = { x: 0.055, y: 0.03 };
/** From the left foot over the crater to the right foot, seen from the middle of its foot. */
const CONE: readonly (readonly [x: number, y: number])[] = [
  [-350, 60], [-330, 4], [-250, -40], [-176, -106], [-120, -176], [-82, -240], [-58, -286],
  [-38, -292], [-20, -272], [6, -266], [30, -276], [46, -300], [64, -290],
  [92, -234], [132, -168], [190, -100], [262, -38], [350, 6], [370, 60],
];
const CRATER = { x: 5, y: -276 };
/** Lava that runs down its side. The last number is how wide it is. */
const STREAMS: readonly (readonly [points: readonly (readonly [number, number])[], width: number])[] = [
  [[[2, -268], [-8, -226], [14, -180], [-4, -122], [10, -60]], 7],
  [[[24, -270], [48, -222], [44, -168], [78, -108]], 5],
  [[[-22, -272], [-52, -216], [-62, -158], [-104, -96]], 5],
];
const SMOKE = { count: 14, rise: 330, drift: 170, seconds: 15 };
const DROPS = 40;
/** How the thrown out drops fly, in pixels and seconds. Far away, everything looks slow. */
const THROW = { up: 300, sideways: 96, gravity: 220, pause: 0.4 };
/** It throws out fire above this level. */
const THROWS_FROM = 0.5;

interface Drop {
  image: Phaser.GameObjects.Image;
  up: number;
  sideways: number;
  start: number;
  size: number;
}

/** A volcano on the horizon. There could really be some here, so in Reality View it has dashed lines. */
export class Volcano implements VolcanoArt {
  private readonly glow: Phaser.GameObjects.Image;
  private readonly heart: Phaser.GameObjects.Image;
  private readonly hotStreams: Phaser.GameObjects.Image;
  private readonly smoke: readonly { image: Phaser.GameObjects.Image; start: number; sway: number }[];
  private readonly drops: readonly Drop[];
  private readonly dashedFire: Phaser.GameObjects.Image;
  private wanted = 0;
  private level = 0;
  /** The smoke flows faster while it is awake, so it has a clock of its own. */
  private smoked = 0;

  /** @param at the middle of its foot on the screen, for somebody at the left end of the world */
  constructor(
    private readonly kit: ArtKit,
    private readonly at: Point,
    stone: Agate,
  ) {
    const { scene, stage, pictures } = kit;
    const random = new Random('volcano');
    const far = <T extends Phaser.GameObjects.Image>(image: T): T => {
      image.setScrollFactor(CLOSENESS.x, CLOSENESS.y);
      return image;
    };
    const shine = (color: number, depth: number): Phaser.GameObjects.Image =>
      far(stage.addPainted(createGlow(scene, color), depth));

    this.glow = shine(0xff7a3a, DEPTH.far - 4);
    const cloud = pictures.paintSoft(96, 96, paintCloud);
    this.smoke = Array.from({ length: SMOKE.count }, (_, i) => ({
      image: far(stage.addPainted(scene.add.image(0, 0, cloud), DEPTH.far - 3)),
      start: i / SMOKE.count,
      sway: random.between(-1, 1),
    }));
    this.addCone(stone).forEach(far);
    this.hotStreams = far(stage.addPainted(this.addStreams(), DEPTH.far - 1));
    this.heart = shine(0xffc05a, DEPTH.far - 1);
    this.drops = Array.from({ length: DROPS }, (_, i) => ({
      image: shine(random.next() < 0.4 ? 0xffe08a : 0xff8a3c, DEPTH.far - 1),
      up: THROW.up * random.between(0.55, 1),
      sideways: THROW.sideways * random.between(-1, 1),
      start: i / DROPS,
      size: random.between(12, 34),
    }));
    this.dashedFire = far(stage.addHonest(this.addDashedFire(), DEPTH.far - 1));
  }

  get isAwake(): boolean {
    return this.wanted > 0;
  }

  /** The spot on the screen where its name tag goes. */
  label({ scrollX, scrollY }: Pick<Moment, 'scrollX' | 'scrollY'>): Point {
    const { x, y } = this.foot;
    return { x: x - 90 - scrollX * CLOSENESS.x, y: y - 130 - scrollY * CLOSENESS.y };
  }

  wake(level: number): void {
    this.wanted = level;
  }

  update({ seconds, time }: Moment): void {
    const isStill = this.kit.isStill();
    // It wakes up quickly and calms down slowly.
    this.level += (this.wanted - this.level) * (1 - Math.exp(-(this.wanted > this.level ? 2.6 : 0.7) * seconds));
    const { level, foot } = this;
    const crater = { x: foot.x + CRATER.x, y: foot.y + CRATER.y };
    const flicker = isStill ? 0 : 0.05 * Math.sin(time * 7) + 0.04 * Math.sin(time * 11.3);
    this.glow
      .setPosition(crater.x, crater.y - 20)
      .setDisplaySize(620 + 260 * level, 460 + 240 * level)
      .setAlpha(0.2 + 0.55 * level + flicker * level);
    this.heart
      .setPosition(crater.x, crater.y - 4)
      .setDisplaySize(110 + 90 * level, 70 + 80 * level)
      .setAlpha(0.45 + 0.5 * level + flicker);
    this.hotStreams.setAlpha(0.25 + 0.75 * level);
    this.blowSmoke(crater, seconds, isStill);
    this.throwFire(crater, time, isStill);
    this.dashedFire.setPosition(crater.x, crater.y).setAlpha(Math.max(0, (level - THROWS_FROM) / (1 - THROWS_FROM)));
  }

  /** Where its foot is in the world of things that hardly move. */
  private get foot(): Point {
    const usualScroll = this.kit.terrain.height - VIEW.height;
    return { x: this.at.x, y: this.at.y + usualScroll * CLOSENESS.y };
  }

  private blowSmoke(crater: Point, seconds: number, isStill: boolean): void {
    if (!isStill) this.smoked += (seconds * (1 + 2.2 * this.level)) / SMOKE.seconds;
    for (const { image, start, sway } of this.smoke) {
      const t = (start + this.smoked) % 1;
      const size = 44 + 190 * t * (0.75 + 0.4 * this.level);
      image
        .setPosition(crater.x + SMOKE.drift * t ** 1.5 + sway * 22 * t, crater.y - 6 - SMOKE.rise * t ** 0.85)
        .setDisplaySize(size, size * 0.86)
        .setAlpha(Math.min(1, t * 9) * (1 - t) ** 0.8 * (0.85 + 0.15 * this.level));
    }
  }

  private throwFire(crater: Point, time: number, isStill: boolean): void {
    const strength = Math.min(1, Math.max(0, (this.level - THROWS_FROM) / 0.3));
    for (const { image, up, sideways, start, size } of this.drops) {
      image.setVisible(strength > 0);
      if (strength === 0) continue;
      const flight = (2 * up) / THROW.gravity;
      // Without motion, the whole fountain hangs in the air like a photo.
      const age = isStill ? start * flight : (time + start * (flight + THROW.pause)) % (flight + THROW.pause);
      const life = Math.min(1, age / flight);
      const height = up * age - (THROW.gravity * age * age) / 2;
      const spot = size * (1.1 - 0.5 * life);
      image
        .setPosition(crater.x + sideways * age, crater.y - height)
        .setDisplaySize(spot, spot)
        .setAlpha(strength * (1 - life) ** 0.6);
    }
  }

  private addCone(stone: Agate): Phaser.GameObjects.Image[] {
    const { foot } = this;
    const points = CONE.map(([x, y]) => ({ x: foot.x + x, y: foot.y + y }));
    const area = areaAround(points, 8);
    const local = CONE.map(([x, y]): [number, number] => [foot.x + x - area.x, foot.y + y - area.y]);
    const paint = paintStone(stone, points, area);
    return addTagged(this.kit, {
      tag: 'theory',
      ...area,
      depth: DEPTH.far - 2,
      outline: polygon(local),
      draw: (context) => {
        context.save();
        context.clip(polygon(local));
        paint(context);
        context.restore();
      },
    });
  }

  /** Lava on its side. It shines more while the volcano is awake. */
  private addStreams(): Phaser.GameObjects.Image {
    const { foot } = this;
    const [width, height, top] = [260, 260, 280];
    const picture = this.kit.pictures.paint(width, height, (context) => {
      context.lineCap = 'round';
      context.lineJoin = 'round';
      for (const [points, thickness] of STREAMS) {
        const line = new Path2D();
        points.forEach(([x, y], i) => {
          const [ax, ay] = points[Math.max(0, i - 1)];
          if (i === 0) line.moveTo(x + width / 2, y + top);
          else line.quadraticCurveTo(ax + width / 2, ay + top, (ax + x) / 2 + width / 2, (ay + y) / 2 + top);
        });
        const fade = (color: string, solid: number): CanvasGradient => {
          const paint = context.createLinearGradient(0, 0, 0, height);
          paint.addColorStop(0, css(rgb(color), solid));
          paint.addColorStop(1, css(rgb(color), 0));
          return paint;
        };
        for (const [color, solid, share] of [['#ff5a1e', 0.35, 3.2], ['#ff8a32', 0.9, 1.2], ['#ffe08a', 1, 0.5]] as const) {
          context.lineWidth = thickness * share;
          context.strokeStyle = fade(color, solid);
          context.stroke(line);
        }
      }
    });
    return this.kit.scene.add.image(foot.x - width / 2, foot.y - top, picture).setOrigin(0);
  }

  /** The fire for Reality View: nobody has seen it, so it is only a dashed guess. */
  private addDashedFire(): Phaser.GameObjects.Image {
    const [width, height] = [240, 180];
    const picture = this.kit.pictures.paint(width, height, (context) => {
      context.setLineDash([6, 6]);
      context.lineWidth = 1.8;
      context.strokeStyle = HONEST.dashes;
      for (const [sideways, up] of [[-70, 0.7], [-34, 0.92], [0, 1], [36, 0.9], [74, 0.68]]) {
        context.beginPath();
        context.moveTo(width / 2, height);
        context.quadraticCurveTo(width / 2 + sideways * 0.5, height - 330 * up, width / 2 + sideways, height - 20);
        context.stroke();
      }
    });
    return this.kit.scene.add.image(0, 0, picture).setOrigin(0.5, 1);
  }
}

/** One soft, dark cloud, a bit brighter where the star shines on it. */
function paintCloud(context: CanvasRenderingContext2D): void {
  const size = context.canvas.width;
  for (const [x, y, radius, color] of [
    [0.4, 0.58, 0.34, '#4a3a4c'], [0.62, 0.56, 0.32, '#5a4552'], [0.5, 0.4, 0.32, '#6b5058'], [0.66, 0.42, 0.24, '#96705f'],
  ] as const) {
    const cloud = context.createRadialGradient(x * size, y * size, 0, x * size, y * size, radius * size);
    for (const [at, solid] of [[0, 0.95], [0.55, 0.6], [1, 0]] as const) cloud.addColorStop(at, css(rgb(color), solid));
    context.fillStyle = cloud;
    context.fillRect(0, 0, size, size);
  }
}
