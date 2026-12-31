import type { Tumbler } from '../../logic/adventure/tumbler';
import { canSee } from '../../view';
import { DEPTH, type ArtKit, type Moment } from '../kit';
import type { Puffs } from '../puffs';
import { Figure } from './figure';
import type { CreatureLook } from './looks';
import { MoodSigns } from './moodSigns';

const BODY = { width: 92, height: 84 };
/** The middle of the body inside its picture. */
const MIDDLE = { x: 46, y: 56 };
const LEG = { width: 12, height: 18 };
const SPIKES = 9;
const DEPTH_OF_IT = DEPTH.explorer + 2;

/**
 * A round creature with sails on its back. It waits for the storm like others
 * wait for a bus. When the storm comes, only a spiky ball is left of it.
 */
export class TumblerArt {
  private readonly body: Figure;
  private readonly ball: Figure;
  private readonly legs: readonly Figure[];
  private readonly signs: MoodSigns;
  private untilPuff = 0;

  constructor(
    private readonly kit: ArtKit,
    private readonly tumbler: Tumbler,
    look: CreatureLook,
    private readonly puffs: Puffs,
  ) {
    this.legs = [0, 1].map(() => addLeg(kit, look));
    this.body = addBody(kit, look, tumbler.size);
    this.ball = addBall(kit, look, tumbler.size);
    this.signs = new MoodSigns(kit);
  }

  update(moment: Moment): void {
    const { seconds, time } = moment;
    const { tumbler, kit } = this;
    const { x, y, size, facing, mood, since } = tumbler;
    const isInView = canSee(moment, x, 120);
    const isStill = kit.isStill();
    this.signs.update(x, y - size - 12, time, isInView && mood === 'curling', isInView ? tumbler.stunnedFor : 0);
    if (!isInView) {
      for (const part of [this.body, this.ball, ...this.legs]) part.hide();
      return;
    }

    // It is curled up in no time, and then it trembles with joy.
    if (mood === 'rolling' || (mood === 'curling' && since > 0.18)) {
      const shake = mood === 'curling' && !isStill ? Math.sin(time * 60) * 1.6 : 0;
      this.ball.place({ x: x + shake, y, turn: tumbler.rolled });
      this.body.hide();
      for (const leg of this.legs) leg.hide();
      if (mood === 'rolling') this.spray(seconds);
      return;
    }

    this.ball.hide();
    const isOnItsBack = mood === 'stunned';
    const isTrotting = mood === 'trotting';
    const breath = isStill ? 0 : Math.sin(time * 2.6) * 0.8;
    const hop = isTrotting && !isStill ? Math.abs(Math.sin(time * 9)) * 3 : 0;
    this.body.place({
      x,
      y: y - 4 - hop + breath,
      turn: isStill || isOnItsBack ? 0 : Math.sin(time * 1.3) * 0.04,
      scaleX: facing,
      scaleY: isOnItsBack ? -1 : 1,
    });
    this.legs.forEach((leg, i) => {
      const step = isTrotting && !isStill ? Math.sin(time * 9 + i * Math.PI) * 6 : 0;
      leg.place({
        x: x + (i - 0.5) * 18 + step,
        y: isOnItsBack ? y - size + 2 : y + size - 5,
        scaleY: isOnItsBack ? -1 : 1,
      });
    });
  }

  /** Frost flies up behind it. */
  private spray(seconds: number): void {
    this.untilPuff -= seconds;
    if (this.untilPuff > 0) return;
    this.untilPuff = 0.1;
    const { x, y, size, facing } = this.tumbler;
    this.puffs.burst(x - facing * size, y + size, 0.1);
  }
}

/** Rings around a middle, a bit smaller each time, like a cut stone. */
function paintRings(
  context: CanvasRenderingContext2D,
  colors: readonly string[],
  ring: (share: number) => Path2D,
): void {
  colors.forEach((color, i) => {
    context.fillStyle = color;
    context.fill(ring(1 - (i / colors.length) * 0.92));
  });
}

/** It looks to the right. The sails on its back lean the other way, out of the wind. */
function addBody(kit: ArtKit, look: CreatureLook, radius: number): Figure {
  const { x, y } = MIDDLE;
  const belly = (share: number): Path2D => {
    const path = new Path2D();
    path.ellipse(x + 3 * (1 - share), y + 3 * (1 - share), (radius + 2) * share, (radius - 1) * share, 0, 0, Math.PI * 2);
    return path;
  };
  const sails = [[-1.05, 42], [-1.6, 50], [-2.2, 44], [-2.75, 34]].map(([angle, length]) => {
    const tip = { x: x + Math.cos(angle) * length, y: y + Math.sin(angle) * length };
    const foot = (turn: number): [number, number] => [
      x + Math.cos(angle + turn) * radius * 0.7,
      y + Math.sin(angle + turn) * radius * 0.7,
    ];
    const sail = new Path2D();
    sail.moveTo(...foot(0.42));
    sail.quadraticCurveTo(x + Math.cos(angle + 0.3) * length * 0.8, y + Math.sin(angle + 0.3) * length * 0.8, tip.x, tip.y);
    sail.quadraticCurveTo(x + Math.cos(angle - 0.12) * length * 0.62, y + Math.sin(angle - 0.12) * length * 0.62, ...foot(-0.42));
    sail.closePath();
    return sail;
  });
  const outline = new Path2D();
  for (const part of [...sails, belly(1)]) outline.addPath(part);

  return new Figure(kit, {
    ...BODY,
    pivot: MIDDLE,
    depth: DEPTH_OF_IT + 1,
    outline,
    net: belly(0.55),
    draw: (context) => {
      context.lineJoin = 'round';
      context.lineWidth = 3;
      context.strokeStyle = look.outline;
      sails.forEach((sail, i) => {
        context.stroke(sail);
        const fill = context.createLinearGradient(x, y - 50, x, y - 10);
        fill.addColorStop(0, look.shell[i % 2 ? 4 : 3] ?? look.shine);
        fill.addColorStop(1, look.shell[1] ?? look.shine);
        context.fillStyle = fill;
        context.fill(sail);
      });
      context.stroke(belly(1));
      paintRings(context, look.shell, belly);
      context.beginPath();
      context.ellipse(x, y, radius * 0.94, radius * 0.84, 0, Math.PI * 1.05, Math.PI * 1.55);
      context.lineWidth = 2;
      context.strokeStyle = look.shine;
      context.stroke();
      paintFace(context, look, x + radius * 0.62, y - 3);
    },
  });
}

/** Two round eyes and a mouth that is looking forward to something. */
function paintFace(context: CanvasRenderingContext2D, look: CreatureLook, x: number, y: number): void {
  context.lineWidth = 1.6;
  context.strokeStyle = look.outline;
  for (const [dx, size] of [[-3, 5], [6, 4]] as const) {
    context.beginPath();
    context.arc(x + dx, y - 3, size, 0, Math.PI * 2);
    context.fillStyle = look.light;
    context.fill();
    context.stroke();
    context.beginPath();
    context.arc(x + dx + 1.4, y - 3.4, size * 0.42, 0, Math.PI * 2);
    context.fillStyle = look.outline;
    context.fill();
  }
  context.lineCap = 'round';
  context.lineWidth = 1.8;
  context.beginPath();
  context.arc(x + 2, y + 4, 4.5, 0.2, Math.PI * 0.8);
  context.stroke();
}

function addBall(kit: ArtKit, look: CreatureLook, radius: number): Figure {
  const size = radius * 3.2;
  const middle = size / 2;
  const ring = (share: number): Path2D => {
    const path = new Path2D();
    path.arc(middle + radius * 0.14 * (1 - share), middle, radius * 0.92 * share, 0, Math.PI * 2);
    return path;
  };
  const spikes = new Path2D();
  for (let i = 0; i < SPIKES; i++) {
    const angle = (i / SPIKES) * Math.PI * 2;
    const at = (turn: number, reach: number): [number, number] => [
      middle + Math.cos(angle + turn) * radius * reach,
      middle + Math.sin(angle + turn) * radius * reach,
    ];
    spikes.moveTo(...at(-0.26, 0.84));
    spikes.quadraticCurveTo(...at(-0.24, 1.16), ...at(-0.42, 1.44));
    spikes.quadraticCurveTo(...at(0.12, 1.24), ...at(0.28, 0.84));
    spikes.closePath();
  }
  const outline = new Path2D();
  outline.addPath(spikes);
  outline.addPath(ring(1));
  return new Figure(kit, {
    width: size,
    height: size,
    depth: DEPTH_OF_IT + 1,
    outline,
    net: ring(0.55),
    draw: (context) => {
      context.lineJoin = 'round';
      context.lineWidth = 3;
      context.strokeStyle = look.outline;
      context.stroke(spikes);
      context.fillStyle = look.shell[3] ?? look.shine;
      context.fill(spikes);
      context.stroke(ring(1));
      paintRings(context, look.shell, ring);
    },
  });
}

function addLeg(kit: ArtKit, look: CreatureLook): Figure {
  const leg = new Path2D();
  leg.roundRect(2, 1, LEG.width - 4, LEG.height - 4, 4);
  return new Figure(kit, {
    ...LEG,
    depth: DEPTH_OF_IT,
    outline: leg,
    draw: (context) => {
      context.lineWidth = 2.6;
      context.strokeStyle = look.outline;
      context.stroke(leg);
      context.fillStyle = look.shell[5] ?? look.shine;
      context.fill(leg);
    },
  });
}
