import type Phaser from 'phaser';
import { createGlow } from './glow';

const MOST = 6;
const SECONDS = 0.95;
const LENGTH = 190;
const PIECES = 12;

interface Star {
  x: number;
  y: number;
  /** Which way it falls, in radians. */
  angle: number;
  speed: number;
  size: number;
  age: number;
}

/** Shooting stars that cross a picture. They come by themselves from time to time, or when somebody asks for one. */
export class ShootingStars {
  private readonly pen: Phaser.GameObjects.Graphics;
  private readonly heads: Phaser.GameObjects.Image[];
  private readonly stars: Star[] = [];
  private untilNext: number;

  /**
   * @param area where they may begin
   * @param every the shortest and the longest break between two of them, in seconds
   */
  constructor(
    scene: Phaser.Scene,
    private readonly area: { x: number; y: number; width: number; height: number },
    private readonly every: readonly [number, number],
    private readonly isStill: () => boolean,
    depth = 0,
  ) {
    this.pen = scene.add.graphics().setDepth(depth);
    this.heads = Array.from({ length: MOST }, () =>
      scene.add.existing(createGlow(scene, 0xfff0d8)).setDepth(depth).setVisible(false),
    );
    this.untilNext = every[0] * 0.6;
  }

  update(seconds: number): void {
    const { pen, stars, heads } = this;
    if (!this.isStill()) {
      this.untilNext -= seconds;
      if (this.untilNext <= 0) this.wish();
    }
    pen.clear();
    for (const star of stars) star.age += seconds;
    while (stars.length > 0 && stars[0].age > SECONDS) stars.shift();
    heads.forEach((head, i) => {
      const star = stars[i];
      head.setVisible(star !== undefined);
      if (star) this.draw(star, head);
    });
  }

  /** One that begins right here, or somewhere in the sky. */
  wish(at?: { x: number; y: number }): void {
    const { area, every, stars } = this;
    this.untilNext = every[0] + Math.random() * (every[1] - every[0]);
    if (this.isStill()) return;
    const { x, y } = at ?? { x: area.x + Math.random() * area.width, y: area.y + Math.random() * area.height };
    // Toward the middle, so that none of them leaves the picture at once.
    const isGoingRight = x < area.x + area.width / 2;
    const slope = 0.32 + Math.random() * 0.35;
    stars.push({ x, y, angle: isGoingRight ? slope : Math.PI - slope, speed: 520 + Math.random() * 320, size: 0.7 + Math.random() * 0.6, age: 0 });
    if (stars.length > MOST) stars.shift();
  }

  private draw({ x, y, angle, speed, size, age }: Star, head: Phaser.GameObjects.Image): void {
    const t = age / SECONDS;
    const light = Math.sin(Math.min(1, t * 1.25) * Math.PI) ** 0.7;
    const [dx, dy] = [Math.cos(angle), Math.sin(angle)];
    const way = speed * age * (1 - 0.25 * t);
    const front = { x: x + dx * way, y: y + dy * way };
    const length = Math.min(way, LENGTH * size);
    for (let i = 0; i < PIECES; i++) {
      const [from, to] = [(i / PIECES) * length, ((i + 1) / PIECES) * length];
      const solid = (1 - i / PIECES) ** 2;
      this.pen.lineStyle(2.4 * size * (1 - i / PIECES) + 0.4, 0xffe9c8, light * solid * 0.9);
      this.pen.lineBetween(front.x - dx * from, front.y - dy * from, front.x - dx * to, front.y - dy * to);
    }
    head.setPosition(front.x, front.y).setDisplaySize(34 * size, 34 * size).setAlpha(light);
  }
}
