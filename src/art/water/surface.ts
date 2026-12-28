import type Phaser from 'phaser';
import { VIEW } from '../../config/tuning';
import type { Stretch } from '../../data/types';
import { css, rgb } from '../color';
import { DEPTH, type ArtKit, type Living, type Moment } from '../kit';

export interface SurfaceLook {
  /** The bright line on top, and the water right below it. */
  crest: string;
  body: string;
}

/** The water is made of posts next to each other. Each one can go up and down like on a spring. */
const POST = 8;
/** Room around the view, so that waves come in from outside. */
const ROOM = 64;
const PICTURE = { width: VIEW.width + ROOM * 2, height: 64, surface: 26 };
/** How hard a post is pulled back to its place, how soon it rests, and how much it moves its neighbors. */
const SPRING = { pull: 26, rest: 1.5, neighbors: 900, ticks: 120 } as const;
const SPLASH = { push: 210, reach: 22 } as const;
const DROPS = 16;

interface Drop {
  image: Phaser.GameObjects.Image;
  x: number;
  y: number;
  speedX: number;
  speedY: number;
}

/** The moving surface of the water. Whatever falls in sends waves to both sides. */
export class Surface implements Living {
  private readonly picture: Phaser.Textures.CanvasTexture;
  private readonly image: Phaser.GameObjects.Image;
  private readonly heights: Float32Array;
  private readonly speeds: Float32Array;
  private readonly drops: readonly Drop[];
  private readonly sea: number;
  private next = 0;
  private left = 0;

  /** @param gravity in pixels per second, every second. The same as for you. */
  constructor(
    private readonly kit: ArtKit,
    private readonly look: SurfaceLook,
    private readonly holes: readonly Stretch[],
    private readonly gravity: number,
  ) {
    const { scene, stage, pictures, terrain } = kit;
    this.sea = terrain.sea ?? 0;
    const posts = Math.ceil(terrain.width / POST) + 1;
    this.heights = new Float32Array(posts);
    this.speeds = new Float32Array(posts);
    this.picture = pictures.canvas(PICTURE.width, PICTURE.height);
    this.image = stage.addPainted(scene.add.image(0, 0, this.picture.key).setOrigin(0), DEPTH.explorer + 5);
    const drop = pictures.paint(12, 12, (context) => {
      context.beginPath();
      context.arc(6, 6, 4.4, 0, Math.PI * 2);
      context.fillStyle = css(rgb(look.body), 0.85);
      context.fill();
      context.beginPath();
      context.arc(5, 4.6, 2, 0, Math.PI * 2);
      context.fillStyle = look.crest;
      context.fill();
    });
    this.drops = Array.from({ length: DROPS }, () => ({
      image: stage.addPainted(scene.add.image(0, 0, drop).setVisible(false), DEPTH.explorer + 6),
      x: 0,
      y: 0,
      speedX: 0,
      speedY: 0,
    }));
  }

  /** @param strength 0 is a fingertip, and 1 is somebody who falls in from high above */
  splash(x: number, strength: number): void {
    if (this.kit.isStill()) return;
    const middle = Math.round(x / POST);
    const reach = Math.ceil(SPLASH.reach / POST);
    for (let i = -reach; i <= reach; i++) {
      const post = middle + i;
      if (post < 0 || post >= this.speeds.length) continue;
      this.speeds[post] += SPLASH.push * strength * Math.cos((i / (reach + 1)) * (Math.PI / 2));
    }
    const count = Math.round(4 + strength * 8);
    for (let i = 0; i < count; i++) {
      const drop = this.drops[this.next];
      this.next = (this.next + 1) % this.drops.length;
      const side = (i / (count - 1)) * 2 - 1;
      drop.x = x + side * 10;
      drop.y = this.sea - 2;
      drop.speedX = side * (50 + Math.random() * 90) * (0.4 + strength);
      drop.speedY = -(120 + Math.random() * 190) * (0.45 + strength * 0.7);
      drop.image.setVisible(true).setScale(0.5 + Math.random() * 0.8);
    }
  }

  update({ seconds, time, scrollX, scrollY }: Moment): void {
    this.moveDrops(seconds);
    const isInView = this.sea > scrollY - 40 && this.sea < scrollY + VIEW.height + 40;
    this.image.setVisible(isInView);
    if (!isInView) return;
    // Small, equal steps. With long ones, springs would explode.
    this.left = Math.min(0.1, this.left + seconds);
    const from = Math.max(1, Math.floor((scrollX - ROOM) / POST));
    const to = Math.min(this.heights.length - 2, Math.ceil((scrollX + VIEW.width + ROOM) / POST));
    for (; this.left > 0; this.left -= 1 / SPRING.ticks) this.spring(from, to, 1 / SPRING.ticks);
    this.paint(Math.floor(scrollX) - ROOM, this.kit.isStill() ? undefined : time);
  }

  private spring(from: number, to: number, seconds: number): void {
    const { heights, speeds } = this;
    for (let i = from; i <= to; i++) {
      const bend = heights[i - 1] + heights[i + 1] - 2 * heights[i];
      speeds[i] += (bend * SPRING.neighbors - heights[i] * SPRING.pull - speeds[i] * SPRING.rest) * seconds;
    }
    for (let i = from; i <= to; i++) heights[i] += speeds[i] * seconds;
  }

  private moveDrops(seconds: number): void {
    for (const drop of this.drops) {
      if (!drop.image.visible) continue;
      drop.speedY += this.gravity * seconds;
      drop.x += drop.speedX * seconds;
      drop.y += drop.speedY * seconds;
      drop.image.setPosition(drop.x, drop.y);
      if (drop.y > this.sea + 4 && drop.speedY > 0) drop.image.setVisible(false);
    }
  }

  /** @param time undefined for water that stands still */
  private paint(left: number, time: number | undefined): void {
    const { context, width, height } = this.picture;
    context.setTransform(1, 0, 0, 1, 0, 0);
    context.clearRect(0, 0, width, height);
    this.image.setPosition(left, this.sea - PICTURE.surface);
    context.translate(-left, PICTURE.surface);
    for (const hole of this.holes) {
      const from = Math.max(hole.from, left);
      const to = Math.min(hole.to, left + width);
      if (from >= to) continue;
      this.trace(from, to, time, 0.9);
      this.fill(from, to, 0.16, 0.5, 1.2);
      this.trace(from, to, time, 0);
      this.fill(from, to, 0.42, 0.95, 2);
    }
    this.picture.refresh();
  }

  /** @param shift moves the slow waves along, for a second row of them behind the first */
  private trace(from: number, to: number, time: number | undefined, shift: number): void {
    const { context } = this.picture;
    context.beginPath();
    for (let x = from; ; x = Math.min(to, x + POST)) {
      context.lineTo(x, this.heightAt(x, time, shift));
      if (x === to) break;
    }
  }

  private fill(from: number, to: number, body: number, crest: number, line: number): void {
    const { context } = this.picture;
    const bottom = PICTURE.height - PICTURE.surface;
    context.lineWidth = line;
    context.strokeStyle = css(rgb(this.look.crest), crest);
    context.stroke();
    context.lineTo(to, bottom);
    context.lineTo(from, bottom);
    const shade = context.createLinearGradient(0, -4, 0, bottom);
    shade.addColorStop(0, css(rgb(this.look.body), body));
    shade.addColorStop(1, css(rgb(this.look.body), 0));
    context.fillStyle = shade;
    context.fill();
  }

  private heightAt(x: number, time: number | undefined, shift: number): number {
    if (time === undefined) return 0;
    const post = Math.min(this.heights.length - 2, Math.floor(x / POST));
    const share = x / POST - post;
    const waves = this.heights[post] * (1 - share) + this.heights[post + 1] * share;
    const slow = Math.sin(x * 0.021 + time * 1.1 + shift * 2.6) * 2.1 + Math.sin(x * 0.049 - time * 1.7 + shift) * 1.1;
    return Math.max(-PICTURE.surface + 2, Math.min(18, waves + slow - shift * 2.4));
  }
}
