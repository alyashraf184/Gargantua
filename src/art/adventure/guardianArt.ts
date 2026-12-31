import type Phaser from 'phaser';
import { GUARDIAN } from '../../config/adventureTuning';
import type { GuardianPlan } from '../../data/adventure';
import type { Guardian, GuardianMood } from '../../logic/adventure/guardian';
import { canSee } from '../../view';
import type { Point } from '../field';
import { DEPTH, type ArtKit, type Living, type Moment } from '../kit';
import type { Puffs } from '../puffs';
import { Figure } from './figure';
import type { CreatureLook } from './looks';
import { MoodSigns } from './moodSigns';
import { addMound } from './mound';
import { RamBody } from './ramArt';
import { RayBody } from './rayArt';
import { StormEelBody } from './stormEelArt';
import { TurtleBody } from './turtleArt';
import { WormBody } from './wormArt';

/** The picture of one kind of guardian. */
export interface GuardianBody {
  /** Draws it the way it is right now. @returns the top of its head */
  pose(moment: Moment): Point;
  hide(): void;
}

type BodyClass = new (kit: ArtKit, guardian: Guardian, look: CreatureLook) => GuardianBody;

const BODIES: Readonly<Record<GuardianPlan['look'], BodyClass>> = {
  turtle: TurtleBody,
  worm: WormBody,
  ray: RayBody,
  ram: RamBody,
  eel: StormEelBody,
};

/** One jump makes two waves, and there are never more than two jumps at once. */
const WAVES = 4;
const WAVE = { width: 64, height: 40 };
/** Right before a big move. */
const WARNING: ReadonlySet<GuardianMood> = new Set(['crouching', 'aiming', 'shaking', 'gathering', 'stalking']);
const DREAMS = 3;

/** A guardian with everything around it: waves, a heap of ground, stars, and dreams. */
export class GuardianArt implements Living {
  private readonly body: GuardianBody;
  private readonly waves: readonly Figure[];
  private readonly mound: Figure;
  private readonly signs: MoodSigns;
  /** Little letters while it sleeps, and hearts once it is a friend. */
  private readonly sleep: readonly Phaser.GameObjects.Image[];
  private readonly hearts: readonly Phaser.GameObjects.Image[];
  private untilPuff = 0;

  constructor(
    private readonly kit: ArtKit,
    private readonly guardian: Guardian,
    look: CreatureLook,
    private readonly puffs: Puffs,
  ) {
    const { scene, stage, pictures } = kit;
    this.body = new BODIES[guardian.plan.look](kit, guardian, look);
    this.waves = Array.from({ length: WAVES }, () => addWave(kit, look));
    // As wide as the place where it hurts to stand.
    this.mound = addMound(kit, look, GUARDIAN.halfWidth * 2);
    this.signs = new MoodSigns(kit, 46);
    const dreams = (draw: (context: CanvasRenderingContext2D) => void): Phaser.GameObjects.Image[] => {
      const picture = pictures.paint(24, 24, draw);
      return Array.from({ length: DREAMS }, () =>
        stage.addPainted(scene.add.image(0, 0, picture).setVisible(false), DEPTH.air + 1),
      );
    };
    this.sleep = dreams(paintZ);
    this.hearts = dreams(paintHeart);
  }

  update(moment: Moment): void {
    const { guardian, kit } = this;
    const { x, y, mood, since } = guardian;
    const isInView = canSee(moment, x, 260);
    this.moveWaves(moment.time);
    this.heap(moment, isInView);
    if (!isInView) {
      this.body.hide();
      this.signs.update(x, y, moment.time, false, 0);
      for (const dream of [...this.sleep, ...this.hearts]) dream.setVisible(false);
      return;
    }

    const head = this.body.pose(moment);
    const isWarning = WARNING.has(mood);
    const stars = mood === 'dizzy' ? GUARDIAN.dizzySeconds - since : 0;
    this.signs.update(head.x, head.y, moment.time, isWarning, stars);
    this.dream(this.sleep, mood === 'asleep', head, moment.time);
    this.dream(this.hearts, mood === 'calm', head, moment.time);
    if (kit.isStill()) return;
    // It scrapes the ground, or runs so fast that the ground flies.
    this.untilPuff -= moment.seconds;
    const isBusy = mood === 'charging' || mood === 'aiming' || mood === 'crouching' || mood === 'sinking';
    if (!isBusy || this.untilPuff > 0) return;
    this.untilPuff = 0.08;
    this.puffs.burst(x - guardian.facing * 40, y, mood === 'charging' ? 0.6 : 0.25);
  }

  /** A cloud of dust on both sides, when it lands or breaks out. */
  shake(strength: number): void {
    const { x, y } = this.guardian;
    for (const side of [-1, 1]) this.puffs.burst(x + side * GUARDIAN.halfWidth * 0.7, y, strength);
  }

  private moveWaves(time: number): void {
    const { terrain } = this.kit;
    this.waves.forEach((figure, i) => {
      const wave = this.guardian.waves[i];
      if (!wave) {
        figure.hide();
        return;
      }
      // It gets smaller toward its end, but never too small to be seen.
      const size = 0.72 + 0.28 * Math.min(1, wave.left / 160);
      const curl = this.kit.isStill() ? 1 : 1 + 0.07 * Math.sin(time * 22 + i);
      figure.place({ x: wave.x, y: terrain.groundY(wave.x) + 5, scaleX: wave.direction * size, scaleY: size * curl });
    });
  }

  /** The heap that runs along above it while it digs. */
  private heap({ seconds, time }: Moment, isInView: boolean): void {
    const { x, mood, since, facing } = this.guardian;
    const isShaking = mood === 'shaking';
    if (!isInView || !(isShaking || mood === 'digging')) {
      this.mound.hide();
      return;
    }
    const isStill = this.kit.isStill();
    const ground = this.kit.terrain.groundY(x);
    const tremble = isStill ? 0 : Math.sin(time * 72) * (isShaking ? 3 : 1);
    const size = isShaking ? 0.9 + Math.min(0.3, since * 0.4) : Math.min(0.62, since * 2);
    this.mound.place({ x: x + tremble, y: ground + 6, scaleX: facing * size, scaleY: size });
    this.untilPuff -= seconds;
    if (this.untilPuff > 0) return;
    this.untilPuff = isShaking ? 0.07 : 0.12;
    this.puffs.burst(x - facing * 24, ground, isShaking ? 0.5 : 0.25);
  }

  private dream(images: readonly Phaser.GameObjects.Image[], isOn: boolean, head: Point, time: number): void {
    const isStill = this.kit.isStill();
    images.forEach((image, i) => {
      const t = isStill ? (i + 0.6) / DREAMS : (time * 0.22 + i / DREAMS) % 1;
      const size = 12 + t * 14;
      image
        .setVisible(isOn)
        .setPosition(head.x + 8 + t * 26 + Math.sin(t * 7) * 5, head.y - 12 - t * 64)
        .setDisplaySize(size, size)
        .setAlpha(Math.min(1, 4 * t, 3 * (1 - t)));
    });
  }
}

/** Loose ground that curls over like a wave at the beach. It runs to the right. */
function addWave(kit: ArtKit, look: CreatureLook): Figure {
  const { width, height } = WAVE;
  const crest = new Path2D();
  crest.moveTo(2, height);
  crest.bezierCurveTo(16, 34, 20, 6, 42, 5);
  crest.bezierCurveTo(56, 6, 61, 16, 57, 23);
  crest.bezierCurveTo(52, 15, 44, 17, 45, 25);
  crest.bezierCurveTo(46, 33, 54, 38, 62, height);
  crest.closePath();
  const foam = new Path2D();
  foam.moveTo(22, 22);
  foam.quadraticCurveTo(30, 10, 43, 9);
  foam.quadraticCurveTo(52, 10, 55, 17);
  return new Figure(kit, {
    width,
    height,
    pivot: { x: width / 2, y: height },
    depth: DEPTH.explorer - 2,
    outline: crest,
    net: foam,
    draw: (context) => {
      context.lineJoin = 'round';
      context.lineCap = 'round';
      context.lineWidth = 3.4;
      context.strokeStyle = look.outline;
      context.stroke(crest);
      const fill = context.createLinearGradient(0, 4, 0, height);
      fill.addColorStop(0, look.shell[4] ?? look.shine);
      fill.addColorStop(0.4, look.shell[3] ?? look.shine);
      fill.addColorStop(1, look.shell[1] ?? look.shine);
      context.fillStyle = fill;
      context.fill(crest);
      context.lineWidth = 3;
      context.strokeStyle = look.light;
      context.stroke(foam);
    },
  });
}

/** Drawn with an outline, because behind it can be anything from snow to lava. */
function outlined(context: CanvasRenderingContext2D, path: Path2D, color: string): void {
  context.lineJoin = 'round';
  context.lineCap = 'round';
  for (const [tone, width] of [['#20101a', 7], [color, 3.2]] as const) {
    context.lineWidth = width;
    context.strokeStyle = tone;
    context.stroke(path);
  }
}

function paintZ(context: CanvasRenderingContext2D): void {
  const letter = new Path2D();
  letter.moveTo(6, 6);
  letter.lineTo(18, 6);
  letter.lineTo(6, 18);
  letter.lineTo(18, 18);
  outlined(context, letter, '#fff4dc');
}

function paintHeart(context: CanvasRenderingContext2D): void {
  const heart = new Path2D();
  heart.moveTo(12, 20);
  heart.bezierCurveTo(1, 12, 4, 4, 9, 5);
  heart.quadraticCurveTo(11.5, 5.5, 12, 8);
  heart.quadraticCurveTo(12.5, 5.5, 15, 5);
  heart.bezierCurveTo(20, 4, 23, 12, 12, 20);
  heart.closePath();
  outlined(context, heart, '#ff9db0');
  context.fillStyle = '#ff6d8b';
  context.fill(heart);
}
