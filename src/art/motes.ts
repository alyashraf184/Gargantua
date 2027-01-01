import Phaser from 'phaser';
import { VIEW } from '../config/tuning';
import { onScreen } from '../view';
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
  /** How far somebody has pushed it away, and how fast it still flies. */
  offX: number;
  offY: number;
  speedX: number;
  speedY: number;
}

/** Dust swirls around whoever moves through it: so close, this strongly, and it calms down this quickly. */
const SWIRL = { reach: 78, drag: 3.1, side: 95, calms: 1.5, returns: 0.42, shock: 300 };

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
        offX: 0,
        offY: 0,
        speedX: 0,
        speedY: 0,
      });
    }
  }

  update({ seconds, scrollX, scrollY, back, gust, explorer, fright }: Moment): void {
    if (!this.isStill()) this.time += seconds;
    this.blown += gust * this.look.gustSpeed * seconds;
    const { drift, sway, opacity, within } = this.look;
    const { time } = this;
    const isStill = this.isStill();
    const body = onScreen({ scrollX, scrollY, back }, explorer.x, explorer.y - 34);
    const shock = fright && { ...onScreen({ scrollX, scrollY, back }, fright.x, fright.y), reach: fright.reach };
    const { vx = 0, vy = 0 } = explorer;
    for (const mote of this.motes) {
      const { image, x, y, closeness, pace, phase } = mote;
      const swing = Math.sin(time * 0.5 * pace + phase);
      image.setPosition(
        wrap(
          x + mote.offX + drift.x * pace * time + this.blown * closeness + swing * sway - scrollX * closeness,
          VIEW.width,
        ),
        wrap(y + mote.offY + drift.y * pace * time + swing * sway * 0.3 - scrollY * closeness, VIEW.height),
      );
      if (!isStill) swirl(mote, body, { vx, vy }, shock, Math.min(seconds, 0.05));
      const twinkle = 0.5 + 0.5 * Math.sin(time * 1.3 * pace + phase * 3);
      const y0 = image.y + scrollY;
      const room = within ? Math.min(y0 - within.top, within.bottom - y0) / FADE : 1;
      const visible = Math.min(1, Math.max(0, room)) * this.strength;
      image.setAlpha((opacity[0] + (opacity[1] - opacity[0]) * twinkle) * visible);
    }
  }
}

/** Whoever runs through dust drags it along, and leaves small whirls behind. */
function swirl(
  mote: Mote,
  body: { x: number; y: number },
  { vx, vy }: { vx: number; vy: number },
  shock: { x: number; y: number; reach: number } | undefined,
  seconds: number,
): void {
  const { image } = mote;
  const [dx, dy] = [image.x - body.x, image.y - body.y];
  const away = Math.hypot(dx, dy) || 1;
  if (away < SWIRL.reach && Math.abs(vx) + Math.abs(vy) > 30) {
    const near = 1 - away / SWIRL.reach;
    // Along with the runner, and at the same time around the runner.
    const turn = Math.sign(vx || 1) * (dy < 0 ? 1 : -1);
    mote.speedX += (vx * SWIRL.drag + (-dy / away) * SWIRL.side * turn) * near * seconds;
    mote.speedY += (vy * SWIRL.drag * 0.6 + (dx / away) * SWIRL.side * turn - 40) * near * seconds;
  }
  if (shock) {
    const [sx, sy] = [image.x - shock.x, image.y - shock.y];
    const far = Math.hypot(sx, sy) || 1;
    if (far < shock.reach) {
      const strength = SWIRL.shock * (1 - far / shock.reach) + 40;
      mote.speedX += (sx / far) * strength;
      mote.speedY += (sy / far) * strength;
    }
  }
  const calm = Math.exp(-SWIRL.calms * seconds);
  mote.speedX *= calm;
  mote.speedY *= calm;
  const home = Math.exp(-SWIRL.returns * seconds);
  mote.offX = mote.offX * home + mote.speedX * seconds;
  mote.offY = mote.offY * home + mote.speedY * seconds;
}

/** Leaving on one side means coming back on the other. */
function wrap(value: number, size: number): number {
  const range = size + EDGE * 2;
  return ((((value + EDGE) % range) + range) % range) - EDGE;
}
