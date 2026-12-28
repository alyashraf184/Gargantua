import type Phaser from 'phaser';
import { STORM } from '../../config/adventureTuning';
import { VIEW } from '../../config/tuning';
import type { StormPlan } from '../../data/adventure';
import type { Winds } from '../../logic/adventure/winds';
import { css, rgb } from '../color';
import { addTagged } from '../honest';
import { DEPTH, type ArtKit, type Living, type Moment } from '../kit';
import { METAL, plate, rod } from '../props';
import { Random } from '../random';
import { Figure } from './figure';

const GUST = { width: 360, height: 26 };
const GUSTS = 26;
const SPEED = 1_250;
/** Room to the left and right of the view, where they come and go. */
const MARGIN = GUST.width;
const POLE = { width: 26, height: 128 };
const SOCK = { width: 78, height: 30 };

interface Gust {
  images: readonly Phaser.GameObjects.Image[];
  x: number;
  y: number;
  pace: number;
}

/**
 * The big gusts: long streaks that race over the whole screen, and wind socks
 * that rise a moment earlier. Wind like this is a theory, so in Reality View it
 * is still there, drawn with dashes.
 */
export class StormArt implements Living {
  private readonly gusts: readonly Gust[];
  private readonly socks: readonly { pole: Figure; sock: Figure; x: number; y: number }[];
  private blown = 0;
  /** From 0 to 1: how far the wind socks have come up. */
  private lift = 0;

  constructor(
    private readonly kit: ArtKit,
    private readonly winds: Winds,
    { socks }: StormPlan,
  ) {
    const random = new Random(`${kit.planet.id} storm`);
    this.gusts = Array.from({ length: GUSTS }, (_, i) => ({
      images: addGust(kit),
      x: random.between(0, VIEW.width + MARGIN * 2),
      y: ((i + random.between(0.1, 0.9)) / GUSTS) * (VIEW.height - 60) + 20,
      pace: random.between(0.8, 1.25),
    }));
    this.socks = socks.map((x) => ({ pole: addPole(kit), sock: addSock(kit), x, y: kit.terrain.groundY(x) }));
  }

  update({ seconds, time }: Moment): void {
    const { winds } = this;
    const isStill = this.kit.isStill();
    const isWarning = winds.storm?.stage === 'warning' && winds.gale === 0;
    // While it is still on its way, a few of them hurry ahead.
    const early = isWarning ? 0.3 * (1 - (winds.storm?.left ?? 0) / STORM.warningSeconds) : 0;
    const strength = Math.max(early, winds.stormStrength);
    if (!isStill) this.blown += seconds * SPEED * (0.5 + 0.5 * strength);

    const range = VIEW.width + MARGIN * 2;
    this.gusts.forEach(({ images, x, y, pace }, i) => {
      const at = (x + this.blown * pace) % range;
      const isEarly = i % 3 === 0;
      const alpha = Math.min(0.8, strength * (isEarly ? 1 : Math.max(0, winds.stormStrength)));
      for (const image of images) image.setVisible(alpha > 0.01).setPosition(at - MARGIN, y).setAlpha(alpha);
    });

    const goal = isWarning ? 0.62 : winds.isStormy ? 1 : 0;
    this.lift += (goal - this.lift) * (1 - Math.exp(-3 * seconds));
    for (const { pole, sock, x, y } of this.socks) {
      const flutter = isStill ? 0 : Math.sin(time * (5 + 22 * this.lift) + x) * (0.03 + 0.05 * this.lift);
      pole.place({ x, y: y + 4 });
      sock.place({ x: x + 2, y: y - POLE.height + 14, turn: (1 - this.lift) * 1.35 + flutter });
    }
  }
}

function addGust(kit: ArtKit): Phaser.GameObjects.Image[] {
  const { width, height } = GUST;
  const streak = new Path2D();
  streak.moveTo(4, height * 0.62);
  streak.bezierCurveTo(width * 0.3, height * 0.1, width * 0.66, height * 0.95, width - 4, height * 0.4);
  const images = addTagged(kit, {
    tag: 'theory',
    x: 0,
    y: 0,
    ...GUST,
    depth: DEPTH.air - 2,
    outline: streak,
    draw: (context) => {
      const light = context.createLinearGradient(0, 0, width, 0);
      light.addColorStop(0, css(rgb('#e6fff2'), 0));
      light.addColorStop(0.7, css(rgb('#f4fff8'), 0.85));
      light.addColorStop(1, css(rgb('#f4fff8'), 0));
      context.lineCap = 'round';
      context.strokeStyle = light;
      for (const [thickness, solid] of [[9, 0.2], [2.6, 1]] as const) {
        context.globalAlpha = solid;
        context.lineWidth = thickness;
        context.stroke(streak);
      }
      context.globalAlpha = 1;
    },
  });
  return images.map((image) => image.setOrigin(0).setScrollFactor(0));
}

function addPole(kit: ArtKit): Figure {
  const { width, height } = POLE;
  const pole = new Path2D();
  pole.moveTo(width / 2, height - 4);
  pole.lineTo(width / 2, 8);
  const foot = new Path2D();
  foot.roundRect(4, height - 12, width - 8, 9, 3);
  const outline = new Path2D();
  outline.addPath(pole);
  outline.addPath(foot);
  return new Figure(kit, {
    width,
    height,
    pivot: { x: width / 2, y: height - 4 },
    depth: DEPTH.targets - 2,
    outline,
    draw: (context) => {
      rod(context, { x: width / 2, y: height - 8 }, { x: width / 2, y: 8 }, 3.4, METAL.shell);
      plate(context, foot, METAL.shade);
    },
  });
}

/** It points to the right, like the wind. Turned by a quarter, it hangs down. */
function addSock(kit: ArtKit): Figure {
  const { width, height } = SOCK;
  const middle = height / 2;
  /** Half its thickness, a share of the way from the pole to the tip. */
  const half = (share: number): number => 11 - share * 6;
  const at = (share: number): number => 4 + share * (width - 8);
  const cloth = new Path2D();
  cloth.moveTo(at(0), middle - half(0));
  cloth.lineTo(at(1), middle - half(1));
  cloth.lineTo(at(1), middle + half(1));
  cloth.lineTo(at(0), middle + half(0));
  cloth.closePath();
  const rings = new Path2D();
  for (const share of [0.25, 0.5, 0.75]) {
    rings.moveTo(at(share), middle - half(share));
    rings.lineTo(at(share), middle + half(share));
  }
  return new Figure(kit, {
    width,
    height,
    pivot: { x: 4, y: middle },
    depth: DEPTH.targets - 1,
    outline: cloth,
    net: rings,
    draw: (context) => {
      plate(context, cloth, METAL.shell);
      context.fillStyle = '#e2603f';
      for (const share of [0, 0.5]) {
        context.beginPath();
        context.moveTo(at(share), middle - half(share));
        context.lineTo(at(share + 0.25), middle - half(share + 0.25));
        context.lineTo(at(share + 0.25), middle + half(share + 0.25));
        context.lineTo(at(share), middle + half(share));
        context.fill();
      }
    },
  });
}
