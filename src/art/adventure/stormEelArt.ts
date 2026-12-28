import type Phaser from 'phaser';
import { GUARDIAN } from '../../config/adventureTuning';
import type { Guardian, GuardianMood } from '../../logic/adventure/guardian';
import type { Point } from '../field';
import { createGlow } from '../glow';
import { DEPTH, type ArtKit, type Moment } from '../kit';
import { polygon } from '../props';
import { Figure } from './figure';
import type { GuardianBody } from './guardianArt';
import type { CreatureLook } from './looks';

const RINGS = 17;
/** Together, the rings are as long as the body that hurts. */
const GAP = GUARDIAN.dashLength / RINGS;
const RING = { width: 74, height: 96 };
const HEAD = { width: 132, height: 104, neck: { x: 34, y: 56 } };
const DEPTH_OF_BODY = DEPTH.explorer - 4;
/** How fast the rest of its body floats to the place behind its head. */
const SETTLES = 2.6;
const EYE = { x: 40, y: -13 };
/**
 * When it turns around, its body slides through a bend, like a train on a loop of
 * track. The part behind the bend already swims the new way.
 */
const BEND = { radius: 36, speed: 620, follows: 16 };
/** The bend has left the tail behind after this many pixels. */
const BEND_ENDS = GUARDIAN.dashLength + BEND.radius * Math.PI;
/** Its head turns over in this time, and never gets thinner than this share. */
const HEAD_TURN = { seconds: 0.2, thinnest: 0.3 };
/** In the middle of the bend, a ring rolls over. It gets a little flatter, but never thin. */
const FLATTEST = 0.8;

/** While it rests, its head swims in a small circle, so that the body curls up. */
const CIRCLES: Readonly<Partial<Record<GuardianMood, { pace: number; across: number; upAndDown: number }>>> = {
  asleep: { pace: 0.55, across: 66, upAndDown: 40 },
  calm: { pace: 1.1, across: 96, upAndDown: 58 },
};
const SLEEPY: ReadonlySet<GuardianMood> = new Set(['asleep', 'calm', 'startled']);

/**
 * An eel as long as a bus, in copper and cream. Only its head has a will of its
 * own: every ring of the body simply follows the one in front of it, like a rope.
 */
export class StormEelBody implements GuardianBody {
  /** The one behind the head comes first. */
  private readonly rings: readonly Figure[];
  private readonly places: Point[];
  private readonly heads: { awake: Figure; sleepy: Figure };
  private readonly eye: Phaser.GameObjects.Image;
  /** From -1 (looks to the left) to 1 (looks to the right). In between, the head is turning over. */
  private side: number;
  private ahead: number;
  /** How much of the body has come out of the bend. */
  private bent = BEND_ENDS;
  /** Shows where it will shoot through the sky. */
  private readonly lane: Figure;

  constructor(
    private readonly kit: ArtKit,
    private readonly guardian: Guardian,
    look: CreatureLook,
  ) {
    const { x, y, facing, plan } = guardian;
    this.side = facing;
    this.ahead = facing;
    this.lane = addLane(kit, plan.arena.to - plan.arena.from + 2 * GUARDIAN.halfWidth);
    // Begins with the tail, because the ring behind the head has to lie on top.
    this.rings = Array.from({ length: RINGS }, (_, i) => addRing(kit, look, RINGS - 1 - i)).reverse();
    this.places = this.rings.map((_, i) => ({ x: x - facing * (i + 1) * GAP, y }));
    this.heads = { awake: addHead(kit, look, false), sleepy: addHead(kit, look, true) };
    const light = Number.parseInt(look.light.slice(1), 16);
    this.eye = kit.stage.addPainted(createGlow(kit.scene, light), DEPTH_OF_BODY + 2);
  }

  pose({ seconds, time }: Moment): Point {
    const { guardian, kit } = this;
    const { x, y, facing, mood, since, lane } = guardian;
    const isStill = kit.isStill();
    const wave = (speed: number, late = 0): number => (isStill ? 0 : Math.sin(time * speed - late));
    const circle = CIRCLES[mood];
    const isDizzy = mood === 'dizzy';
    const isLocked = mood === 'stalking' && lane !== undefined;
    const shake = isLocked || mood === 'waking' || mood === 'roaring' ? wave(70) * 2 : 0;
    const head = circle
      ? {
          x: x + (isStill ? 0 : Math.cos(time * circle.pace) * circle.across),
          y: y + (isStill ? 0 : Math.sin(time * circle.pace) * circle.upAndDown),
        }
      : { x: x + shake + (isDizzy ? wave(3) * 9 : 0), y: y + (isDizzy ? wave(2.1) * 12 : wave(1.6) * 3) };
    // In its circle, it looks where it swims.
    const ahead = circle && !isStill ? (Math.sin(time * circle.pace) > 0 ? -1 : 1) : facing;
    const nod = mood === 'roaring' ? -0.42 : isDizzy ? wave(4.2) * 0.26 : isLocked ? 0.05 : wave(1.3) * 0.05;

    if (ahead !== this.ahead) this.bent = 0;
    this.ahead = ahead;
    this.bent = isStill ? BEND_ENDS : Math.min(BEND_ENDS, this.bent + BEND.speed * seconds);
    const turned = isStill ? 2 : (2 * seconds) / HEAD_TURN.seconds;
    this.side += Math.max(-turned, Math.min(turned, ahead - this.side));
    const side = (this.side < 0 ? -1 : 1) * Math.max(HEAD_TURN.thinnest, Math.sin((Math.abs(this.side) * Math.PI) / 2));

    this.follow(head, circle !== undefined, seconds, isStill);
    const [face, other] = SLEEPY.has(mood) ? [this.heads.sleepy, this.heads.awake] : [this.heads.awake, this.heads.sleepy];
    face.place({ ...head, turn: nod * side, scaleX: side });
    other.hide();
    this.rings.forEach((ring, i) => {
      const place = this.places[i];
      const before = i === 0 ? head : this.places[i - 1];
      const amount = mood === 'dashing' ? 2.5 : 6;
      // It looks to the ring in front of it, and its back is always on the upper side.
      const turn = Math.atan2(before.y - place.y, before.x - place.x);
      const roll = Math.cos(turn);
      ring.place({
        x: place.x,
        y: place.y + wave(mood === 'dashing' ? 26 : 5, i * 0.62) * amount,
        turn,
        scaleY: (roll < 0 ? -1 : 1) * Math.max(FLATTEST, Math.abs(roll)),
      });
    });

    const heat = isLocked || mood === 'dashing' ? 1 : mood === 'stalking' ? Math.min(1, since) * 0.7 : 0.3;
    this.eye
      .setVisible(!SLEEPY.has(mood))
      .setPosition(head.x + EYE.x * side, head.y + EYE.y)
      .setDisplaySize(50 + 90 * heat, 50 + 90 * heat)
      .setAlpha(0.35 + 0.5 * heat);
    if (isLocked) {
      const { from, to } = guardian.plan.arena;
      this.lane.place({ x: (from + to) / 2, y: lane, alpha: isStill ? 0.9 : 0.75 + 0.25 * Math.sin(time * 24) });
    } else {
      this.lane.hide();
    }
    return { x: head.x + 10 * side, y: head.y - 40 };
  }

  hide(): void {
    for (const part of [...this.rings, this.heads.awake, this.heads.sleepy, this.lane]) part.hide();
    this.eye.setVisible(false);
  }

  /** Every ring keeps its distance to the one in front of it, and slowly floats to its place behind the head. */
  private follow(head: Point, isCurled: boolean, seconds: number, isStill: boolean): void {
    let before = head;
    const pace = this.bent < BEND_ENDS ? BEND.follows : SETTLES;
    const share = isStill ? 1 : 1 - Math.exp(-pace * seconds);
    this.places.forEach((place, i) => {
      if (!isCurled) {
        const { behind, below } = this.placeBehind((i + 1) * GAP);
        place.x += (head.x - this.ahead * behind - place.x) * share;
        place.y += (head.y + below - place.y) * share;
      }
      const [dx, dy] = [place.x - before.x, place.y - before.y];
      const distance = Math.hypot(dx, dy);
      if (distance > GAP) {
        place.x = before.x + (dx / distance) * GAP;
        place.y = before.y + (dy / distance) * GAP;
      }
      before = place;
    });
  }

  /** Where a part of the body belongs: on the new side, in the bend, or still below the head and on the old side. */
  private placeBehind(distance: number): { behind: number; below: number } {
    const { radius } = BEND;
    const inBend = (distance - this.bent) / radius;
    if (inBend <= 0) return { behind: distance, below: 0 };
    if (inBend < Math.PI) {
      return { behind: this.bent + radius * Math.sin(inBend), below: radius * (1 - Math.cos(inBend)) };
    }
    return { behind: this.bent - radius * (inBend - Math.PI), below: radius * 2 };
  }
}

/** @param order 0 is right behind the head. The body gets thinner toward its tail. */
function addRing(kit: ArtKit, look: CreatureLook, order: number): Figure {
  const { width, height } = RING;
  const middle = { x: width / 2, y: height / 2 + 6 };
  const share = order / (RINGS - 1);
  const radius = 11 + 20 * Math.sin(Math.PI * (0.42 + 0.56 * share)) ** 0.8;
  const body = new Path2D();
  body.ellipse(middle.x, middle.y, Math.min(radius, 26), radius, 0, 0, Math.PI * 2);
  // A sail runs along its whole back, and the last ring has a tail like a flag.
  const isTail = order === RINGS - 1;
  const sail = isTail
    ? polygon([[middle.x + 4, middle.y - 6], [4, middle.y - 26], [14, middle.y], [4, middle.y + 26], [middle.x + 4, middle.y + 6]])
    : polygon([[middle.x - 17, middle.y - radius + 6], [middle.x - 21, middle.y - radius - 15], [middle.x + 15, middle.y - radius + 5]]);
  const outline = new Path2D();
  outline.addPath(sail);
  outline.addPath(body);
  const isLight = order % 4 === 1;
  return new Figure(kit, {
    width,
    height,
    pivot: middle,
    depth: DEPTH_OF_BODY,
    outline,
    draw: (context) => {
      context.lineJoin = 'round';
      context.lineWidth = 3;
      context.strokeStyle = look.outline;
      context.stroke(sail);
      context.fillStyle = look.shell[3];
      context.fill(sail);
      context.stroke(body);
      const skin = context.createLinearGradient(0, middle.y - radius, 0, middle.y + radius);
      skin.addColorStop(0, isLight ? look.shell[3] : look.shell[0]);
      skin.addColorStop(0.5, isLight ? '#fff4dc' : look.shell[4]);
      skin.addColorStop(0.68, isLight ? look.shell[3] : look.shell[1]);
      skin.addColorStop(1, look.shell[2]);
      context.fillStyle = skin;
      context.fill(body);
      // A row of small lights along its side.
      context.beginPath();
      context.arc(middle.x, middle.y - radius * 0.1, Math.max(2, radius * 0.12), 0, Math.PI * 2);
      context.fillStyle = look.light;
      context.fill();
    },
  });
}

/** Looks to the right. */
function addHead(kit: ArtKit, look: CreatureLook, isSleepy: boolean): Figure {
  const { width, height, neck } = HEAD;
  const at = (x: number, y: number): [number, number] => [neck.x + x, neck.y + y];
  const skull = new Path2D();
  skull.moveTo(...at(-20, -26));
  skull.bezierCurveTo(...at(6, -40), ...at(44, -36), ...at(74, -10));
  skull.quadraticCurveTo(...at(82, -2), ...at(74, 4));
  skull.lineTo(...at(34, 9));
  skull.lineTo(...at(64, 14));
  skull.bezierCurveTo(...at(48, 34), ...at(8, 36), ...at(-20, 26));
  skull.quadraticCurveTo(...at(-30, 0), ...at(-20, -26));
  skull.closePath();
  const crest = polygon([at(-22, -22), at(-26, -46), at(-6, -37), at(4, -52), at(18, -36), at(34, -42), at(38, -28)]);
  const beard = new Path2D();
  beard.moveTo(...at(44, 22));
  beard.quadraticCurveTo(...at(38, 38), ...at(18, 40));
  beard.moveTo(...at(30, 26));
  beard.quadraticCurveTo(...at(20, 42), ...at(2, 42));
  const mouth = polygon([at(74, 4), at(34, 9), at(64, 14)], false);
  const outline = new Path2D();
  for (const part of [crest, skull]) outline.addPath(part);
  return new Figure(kit, {
    width,
    height,
    pivot: neck,
    depth: DEPTH_OF_BODY + 1,
    outline,
    net: beard,
    draw: (context) => {
      context.lineJoin = 'round';
      context.lineCap = 'round';
      for (const [color, line] of [[look.outline, 6], [look.shell[3], 2.8]] as const) {
        context.lineWidth = line;
        context.strokeStyle = color;
        context.stroke(beard);
      }
      context.lineWidth = 3.4;
      context.strokeStyle = look.outline;
      context.stroke(crest);
      context.fillStyle = look.shell[3];
      context.fill(crest);
      context.stroke(skull);
      const skin = context.createLinearGradient(0, neck.y - 34, 0, neck.y + 32);
      skin.addColorStop(0, look.shell[0]);
      skin.addColorStop(0.45, look.shell[4]);
      skin.addColorStop(0.62, look.shell[1]);
      skin.addColorStop(1, look.shell[3]);
      context.fillStyle = skin;
      context.fill(skull);
      context.lineWidth = 3;
      context.stroke(mouth);
      drawEye(context, look, at(EYE.x, EYE.y), isSleepy);
      // One nostril.
      context.beginPath();
      context.arc(...at(66, -8), 2, 0, Math.PI * 2);
      context.fillStyle = look.outline;
      context.fill();
    },
  });
}

function drawEye(context: CanvasRenderingContext2D, look: CreatureLook, [x, y]: [number, number], isSleepy: boolean): void {
  if (isSleepy) {
    context.lineWidth = 3.2;
    context.strokeStyle = look.outline;
    context.beginPath();
    context.arc(x, y - 3, 8, 0.15 * Math.PI, 0.85 * Math.PI);
    context.stroke();
    return;
  }
  context.beginPath();
  context.arc(x, y, 9, 0, Math.PI * 2);
  context.lineWidth = 3;
  context.strokeStyle = look.outline;
  context.stroke();
  context.fillStyle = look.light;
  context.fill();
  context.beginPath();
  context.ellipse(x + 2.5, y, 2.6, 6, 0, 0, Math.PI * 2);
  context.fillStyle = look.outline;
  context.fill();
}

/** A band of light through its whole place, with arrows on both edges. */
function addLane(kit: ArtKit, width: number): Figure {
  const height = GUARDIAN.dashThickness * 2 + 8;
  const edges = new Path2D();
  for (const y of [4, height - 4]) {
    edges.moveTo(4, y);
    edges.lineTo(width - 4, y);
  }
  return new Figure(kit, {
    width,
    height,
    depth: DEPTH_OF_BODY - 1,
    outline: edges,
    isHollow: true,
    draw: (context) => {
      const band = context.createLinearGradient(0, 0, 0, height);
      for (const [at, color] of [[0, 'rgba(255, 214, 130, 0.5)'], [0.5, 'rgba(255, 214, 130, 0.12)'], [1, 'rgba(255, 214, 130, 0.5)']] as const) {
        band.addColorStop(at, color);
      }
      context.fillStyle = band;
      context.fillRect(4, 4, width - 8, height - 8);
      context.lineCap = 'round';
      context.setLineDash([26, 14]);
      for (const [color, line] of [['rgba(40, 16, 60, 0.8)', 7], ['#fff0a8', 3.4]] as const) {
        context.lineWidth = line;
        context.strokeStyle = color;
        context.stroke(edges);
      }
    },
  });
}
