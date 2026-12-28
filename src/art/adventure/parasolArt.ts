import type Phaser from 'phaser';
import { PARASOL } from '../../config/adventureTuning';
import { VIEW } from '../../config/tuning';
import type { Parasol } from '../../logic/adventure/parasol';
import { createGlow } from '../glow';
import { DEPTH, type ArtKit, type Living, type Moment } from '../kit';
import { polygon } from '../props';
import { Figure } from './figure';
import { paintShadeSign, SHADE_SIGN } from './flareLight';
import type { CreatureLook } from './looks';
import { MoodSigns } from './moodSigns';
import { MovingShade } from './movingShade';

const HAT = { width: PARASOL.hat + 24, height: 74, foot: 58 };
const BODY = { width: 64, height: 62 };
/** Both halves of a leg are this long. Together they are a bit longer than the way to the ground. */
const BONE = 88;
const LEGS = 3;
/** How far it walks until the same foot moves again, and the part of this in which a foot is in the air. */
const STRIDE = 96;
const SWING = 1 / LEGS;
/** From the middle of the hat to the hips. */
const HIP = 44;

/** A slow giant on three legs. Its hat is a slice of agate, and below it is shade. */
export class ParasolArt implements Living {
  private readonly hat: Figure;
  private readonly body: Figure;
  private readonly bones: readonly (readonly [thigh: Figure, shin: Figure])[];
  private readonly eyes: Phaser.GameObjects.Image;
  private readonly shade: MovingShade;
  /** While a flare is on its way: this is a safe place, too. */
  private readonly shelter: Phaser.GameObjects.Image;
  private readonly signs: MoodSigns;

  constructor(
    private readonly kit: ArtKit,
    private readonly parasol: Parasol,
    look: CreatureLook,
    private readonly isDangerNear: () => boolean,
  ) {
    this.bones = Array.from({ length: LEGS }, () => [addBone(kit, look, 9, 7), addBone(kit, look, 7, 5)] as const);
    this.body = addBody(kit, look);
    this.hat = addHat(kit, look);
    this.shade = new MovingShade(kit);
    const sign = kit.pictures.paint(SHADE_SIGN, SHADE_SIGN, paintShadeSign);
    this.shelter = kit.stage.addPainted(kit.scene.add.image(0, 0, sign), DEPTH.marks);
    const color = Number.parseInt(look.light.slice(1), 16);
    this.eyes = kit.stage.addPainted(createGlow(kit.scene, color).setDisplaySize(76, 56), DEPTH.targets + 6);
    this.signs = new MoodSigns(kit, 40);
  }

  update({ time, scrollX }: Moment): void {
    const { parasol, kit } = this;
    const { x, y, openness, mood, facing } = parasol;
    const isInView = x > scrollX - 220 && x < scrollX + VIEW.width + 220;
    this.signs.update(x, y - 40, time, false, isInView ? parasol.stunnedFor : 0);
    this.eyes.setVisible(isInView);
    if (!isInView) {
      this.hide();
      return;
    }
    const isStill = kit.isStill();
    const isWalking = mood === 'strolling' && !isStill;
    const nod = isWalking ? Math.sin((x / STRIDE) * Math.PI * 2 * LEGS) * 2.5 : 0;
    const breath = isStill ? 0 : Math.sin(time * 1.3) * 1.5;
    // A closed hat is narrow and hangs down, like a wet umbrella.
    const wide = 0.24 + 0.76 * openness;
    this.hat.place({ x, y: y + nod + breath, turn: nod * 0.006, scaleX: wide, scaleY: 1.5 - 0.5 * openness });
    this.body.place({ x: x + facing * 4, y: y + 26 + nod, scaleX: facing });
    this.eyes.setPosition(x + facing * 16, y + 30 + nod).setAlpha(mood === 'stunned' ? 0.12 : 0.5);
    this.bones.forEach((leg, i) => this.placeLeg(leg, i, nod));
    const shade = parasol.shadeAt(kit.terrain.groundY(x));
    if (shade) this.shade.show(shade, (openness - PARASOL.shadeFrom) / (1 - PARASOL.shadeFrom));
    else this.shade.hide();
    const bob = isStill ? 0 : Math.sin(time * 3) * 5;
    this.shelter.setVisible(shade !== undefined && this.isDangerNear()).setPosition(x, y - 52 + bob);
  }

  private hide(): void {
    this.hat.hide();
    this.body.hide();
    this.shade.hide();
    this.shelter.setVisible(false);
    for (const leg of this.bones) for (const bone of leg) bone.hide();
  }

  /**
   * Where a foot is depends only on how far it has walked, so it looks right in
   * both directions, and the feet never slide.
   */
  private placeLeg([thigh, shin]: readonly [Figure, Figure], leg: number, nod: number): void {
    const { x, y } = this.parasol;
    const walked = x / STRIDE + leg / LEGS;
    const steps = Math.floor(walked);
    const phase = walked - steps;
    // Most of the time it stands still. Then it swings over to the next place.
    const swing = Math.max(0, (phase - (1 - SWING)) / SWING);
    const eased = swing * swing * (3 - 2 * swing);
    const spread = (leg - (LEGS - 1) / 2) * 34;
    const footX = (steps + eased - leg / LEGS + (1 - SWING) / 2) * STRIDE + spread;
    const lift = Math.sin(swing * Math.PI) * 16;
    const foot = { x: footX, y: this.kit.terrain.groundY(footX) - lift };
    const hip = { x: x + spread * 0.32, y: y + HIP + nod };
    const across = foot.x - hip.x;
    const down = foot.y - hip.y;
    const reach = Math.min(Math.hypot(across, down), BONE * 1.98);
    // Two bones of the same length: the knee is above the middle, bent to the outside.
    const bend = Math.acos(reach / (2 * BONE));
    const straight = Math.atan2(-across, down);
    const side = spread === 0 ? this.parasol.facing : Math.sign(spread);
    const knee = straight - side * bend;
    thigh.place({ x: hip.x, y: hip.y, turn: knee });
    const kneeX = hip.x - Math.sin(knee) * BONE;
    const kneeY = hip.y + Math.cos(knee) * BONE;
    shin.place({ x: kneeX, y: kneeY, turn: Math.atan2(kneeX - foot.x, foot.y - kneeY) });
  }
}

/** One half of a leg. It hangs down from its upper end. */
function addBone(kit: ArtKit, look: CreatureLook, above: number, below: number): Figure {
  const width = 26;
  const middle = width / 2;
  const top = 8;
  const bone = polygon([
    [middle - above / 2, top], [middle + above / 2, top], [middle + below / 2, top + BONE], [middle - below / 2, top + BONE],
  ]);
  const joint = new Path2D();
  joint.arc(middle, top, above * 0.78, 0, Math.PI * 2);
  const outline = new Path2D();
  outline.addPath(bone);
  outline.addPath(joint);
  return new Figure(kit, {
    width,
    height: BONE + top + 6,
    pivot: { x: middle, y: top },
    depth: DEPTH.targets + 3,
    outline,
    draw: (context) => {
      context.lineJoin = 'round';
      context.lineWidth = 3;
      context.strokeStyle = look.outline;
      context.stroke(bone);
      context.stroke(joint);
      const shell = context.createLinearGradient(middle - 5, 0, middle + 5, 0);
      shell.addColorStop(0, look.shell[0]);
      shell.addColorStop(1, look.shell[1]);
      context.fillStyle = shell;
      context.fill(bone);
      context.save();
      context.clip(bone);
      context.fillStyle = look.shell[2];
      for (let y = top + 18; y < BONE; y += 21) context.fillRect(0, y, width, 5);
      context.restore();
      context.fillStyle = look.shell[3];
      context.fill(joint);
    },
  });
}

/** A round belly with two sleepy eyes. */
function addBody(kit: ArtKit, look: CreatureLook): Figure {
  const { width, height } = BODY;
  const middle = width / 2;
  const belly = (share: number): Path2D => {
    const path = new Path2D();
    path.ellipse(middle, 30, 26 * share, 25 * share, 0, 0, Math.PI * 2);
    return path;
  };
  const eyes = new Path2D();
  for (const x of [middle + 6, middle + 18]) {
    eyes.moveTo(x + 4, 31);
    eyes.ellipse(x, 31, 4, 5.5, 0, 0, Math.PI * 2);
  }
  return new Figure(kit, {
    width,
    height,
    depth: DEPTH.targets + 4,
    outline: belly(1),
    net: eyes,
    draw: (context) => {
      context.lineWidth = 3.5;
      context.strokeStyle = look.outline;
      context.stroke(belly(1));
      [look.shell[0], look.shell[5], look.shell[1], look.shell[3]].forEach((color, i) => {
        context.fillStyle = color;
        context.fill(belly(1 - i * 0.2));
      });
      context.lineWidth = 3;
      context.stroke(eyes);
      context.fillStyle = look.light;
      context.fill(eyes);
      // Heavy lids. It is always a bit tired.
      context.fillStyle = look.outline;
      context.fillRect(middle, 24, 26, 5);
    },
  });
}

/** Wide and flat, with bands like a cut stone. The starlight catches its top. */
function addHat(kit: ArtKit, look: CreatureLook): Figure {
  const { width, height, foot } = HAT;
  const middle = width / 2;
  const half = PARASOL.hat / 2;
  /** @param share 1 is the whole hat. Smaller ones lie inside it. */
  const cap = (share: number): Path2D => {
    const reach = half * share;
    const base = foot - (1 - share) * 6;
    const top = foot - 50 * share;
    const path = new Path2D();
    path.moveTo(middle - reach, base);
    path.bezierCurveTo(middle - reach * 0.86, base - 30 * share, middle - reach * 0.34, top, middle, top);
    path.bezierCurveTo(middle + reach * 0.34, top, middle + reach * 0.86, base - 30 * share, middle + reach, base);
    path.quadraticCurveTo(middle, base + 16 * share, middle - reach, base);
    path.closePath();
    return path;
  };
  const ribs = new Path2D();
  for (const share of [-0.66, -0.33, 0, 0.33, 0.66]) {
    ribs.moveTo(middle, foot - 50);
    ribs.quadraticCurveTo(middle + half * share, foot - 36, middle + half * share * 1.35, foot + 5);
  }
  return new Figure(kit, {
    width,
    height,
    pivot: { x: middle, y: foot - 18 },
    depth: DEPTH.targets + 5,
    outline: cap(1),
    net: ribs,
    draw: (context) => {
      context.lineJoin = 'round';
      context.lineWidth = 4;
      context.strokeStyle = look.outline;
      context.stroke(cap(1));
      const bands = [look.shell[2], look.shell[0], look.shell[3], look.shell[5], look.shell[1], look.shell[4], look.shell[1]];
      bands.forEach((color, i) => {
        context.fillStyle = color;
        context.fill(cap(1 - i * 0.13));
      });
      context.save();
      context.clip(cap(1));
      // The side below is in its own shade.
      const below = context.createLinearGradient(0, foot - 12, 0, foot + 10);
      below.addColorStop(0, 'rgba(18, 6, 14, 0)');
      below.addColorStop(1, 'rgba(18, 6, 14, 0.75)');
      context.fillStyle = below;
      context.fillRect(0, 0, width, height);
      context.lineWidth = 5;
      context.strokeStyle = look.shine;
      context.globalAlpha = 0.85;
      context.stroke(cap(0.985));
      context.restore();
    },
  });
}
