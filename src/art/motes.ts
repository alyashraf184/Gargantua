import Phaser from 'phaser';
import { VIEW } from '../config/tuning';
import { css, rgb } from './color';
import type { ArtKit, Moment } from './kit';
import { Random } from './random';

/** Tiny things floating in the air: dust, snow or sparks. */
export interface MotesLook {
  count: number;
  color: string;
  /** Smallest and largest width in pixels. */
  size: readonly [number, number];
  opacity: readonly [number, number];
  /** Average speed in pixels per second. */
  drift: { x: number; y: number };
  /** How much faster a gust of wind carries them. */
  gustSpeed: number;
  /** How far they swing from side to side. */
  sway: number;
  /** True for things that shine, such as sparks. */
  shines: boolean;
  /** Only between these two heights of the world, for example only above the water. */
  within?: { top: number; bottom: number };
}

/** They fade away over this many pixels where their part of the world ends. */
const FADE = 34;

interface Mote {
  image: Phaser.GameObjects.Image;
  x: number;
  y: number;
  /** Near ones are bigger and move faster past the view. */
  closeness: number;
  pace: number;
  phase: number;
}

/** Room around the view, so motes leave the picture before they come back. */
const EDGE = 20;

export class Motes {
  /** 0 to 1. Fades all of them together. */
  strength = 1;
  private readonly motes: Mote[] = [];
  /** Stops growing while the player wants less motion. */
  private time = 0;
  /** How far all gusts together have carried them so far. */
  private blown = 0;
  private readonly isStill: () => boolean;

  constructor(
    kit: ArtKit,
    private readonly look: MotesLook,
    depth: number,
  ) {
    this.isStill = kit.isStill;
    const random = new Random(`${kit.planet.id} motes ${look.color}`);
    const picture = kit.pictures.paint(16, 16, (context) => {
      const glow = context.createRadialGradient(8, 8, 0, 8, 8, 8);
      glow.addColorStop(0, css(rgb(look.color)));
      glow.addColorStop(0.4, css(rgb(look.color), 0.65));
      glow.addColorStop(1, css(rgb(look.color), 0));
      context.fillStyle = glow;
      context.fillRect(0, 0, 16, 16);
    });
    for (let i = 0; i < look.count; i++) {
      const near = random.next();
      const size = look.size[0] + (look.size[1] - look.size[0]) * near;
      const image = kit.scene.add.image(0, 0, picture).setScrollFactor(0).setScale(size / 16);
      if (look.shines) image.setBlendMode(Phaser.BlendModes.ADD);
      this.motes.push({
        image: kit.stage.addPainted(image, depth),
        x: random.between(0, VIEW.width),
        y: random.between(0, VIEW.height),
        closeness: 0.5 + near * 0.7,
        pace: random.between(0.6, 1.4),
        phase: random.between(0, Phaser.Math.TAU),
      });
    }
  }

  update({ seconds, scrollX, scrollY, gust }: Moment): void {
    if (!this.isStill()) this.time += seconds;
    this.blown += gust * this.look.gustSpeed * seconds;
    const { drift, sway, opacity, within } = this.look;
    const { time } = this;
    for (const { image, x, y, closeness, pace, phase } of this.motes) {
      const swing = Math.sin(time * 0.5 * pace + phase);
      image.setPosition(
        wrap(
          x + drift.x * pace * time + this.blown * closeness + swing * sway - scrollX * closeness,
          VIEW.width,
        ),
        wrap(y + drift.y * pace * time + swing * sway * 0.3 - scrollY * closeness, VIEW.height),
      );
      const twinkle = 0.5 + 0.5 * Math.sin(time * 1.3 * pace + phase * 3);
      const y0 = image.y + scrollY;
      const room = within ? Math.min(y0 - within.top, within.bottom - y0) / FADE : 1;
      const visible = Math.min(1, Math.max(0, room)) * this.strength;
      image.setAlpha((opacity[0] + (opacity[1] - opacity[0]) * twinkle) * visible);
    }
  }
}

/** Leaving on one side means coming back on the other. */
function wrap(value: number, size: number): number {
  const range = size + EDGE * 2;
  return ((((value + EDGE) % range) + range) % range) - EDGE;
}
