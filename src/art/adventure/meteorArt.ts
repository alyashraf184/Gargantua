import type Phaser from 'phaser';
import { METEORS, SHARDS } from '../../config/adventureTuning';
import type { Meteors } from '../../logic/adventure/meteors';
import { makeCrystal, paintCrystal, traceCrystals, type CrystalLook } from '../crystal';
import { createGlow } from '../glow';
import { DEPTH, type ArtKit, type Living, type Moment } from '../kit';
import { Random } from '../random';
import { Figure } from './figure';

/** More than this many are never there at once. */
const MOST = 6;
const SIZE = { width: 44, height: 56 };
/** The same turquoise as every other shard. So nobody mixes them up with the rocks, which hurt. */
const LOOK: CrystalLook = { deep: '#14808a', middle: '#4fe3d0', bright: '#f2fffb', lightFrom: 'right' };
const LIGHT = 0x63f0dc;
const TAIL = { width: 330, height: 40 };
const FLIES = Math.atan2(METEORS.speedY, METEORS.speedX);
/** Sparks that stay behind in the air. */
const SPARKS = { count: 60, every: 0.035, seconds: 0.95 };
/** In its last seconds it goes out slowly, so that you can see: now or never. */
const FADES = 1.5;

interface Drawn {
  crystal: Figure;
  halo: Phaser.GameObjects.Image;
  tail: Phaser.GameObjects.Image;
  /** Where it will come down. */
  welcome: Phaser.GameObjects.Image;
}

interface Spark {
  image: Phaser.GameObjects.Image;
  x: number;
  y: number;
  sway: number;
  age: number;
}

/** Shards on their way down from the sky, with a long tail of light. */
export class MeteorArt implements Living {
  private readonly drawn: readonly Drawn[];
  private readonly sparks: readonly Spark[];
  private next = 0;
  private wait = 0;

  constructor(
    private readonly kit: ArtKit,
    private readonly meteors: Meteors,
  ) {
    const { scene, stage, pictures } = kit;
    const tail = pictures.paintSoft(TAIL.width / 2, TAIL.height / 2, paintTail);
    const random = new Random('meteors');
    this.drawn = Array.from({ length: MOST }, () => ({
      crystal: addCrystal(kit, random),
      halo: stage.addPainted(createGlow(scene, LIGHT).setVisible(false), DEPTH.explorer + 3),
      tail: stage.addPainted(
        scene.add.image(0, 0, tail).setOrigin(1, 0.5).setDisplaySize(TAIL.width, TAIL.height).setBlendMode('ADD').setVisible(false),
        DEPTH.explorer + 2,
      ),
      welcome: stage.addPainted(createGlow(scene, LIGHT).setVisible(false), DEPTH.onLand + 4),
    }));
    this.sparks = Array.from({ length: SPARKS.count }, () => ({
      image: stage.addPainted(createGlow(scene, 0xb8fff0).setVisible(false), DEPTH.explorer + 2),
      x: 0,
      y: 0,
      sway: 0,
      age: Infinity,
    }));
  }

  update({ seconds, time }: Moment): void {
    const { flying } = this.meteors;
    const isStill = this.kit.isStill();
    this.wait -= seconds;
    const leavesSpark = !isStill && this.wait <= 0;
    if (leavesSpark) this.wait = SPARKS.every;
    this.drawn.forEach(({ crystal, halo, tail, welcome }, i) => {
      const meteor = flying[i];
      const isFalling = meteor !== undefined && meteor.left > 0;
      halo.setVisible(meteor !== undefined);
      welcome.setVisible(meteor !== undefined);
      tail.setVisible(isFalling && !isStill);
      if (!meteor) {
        crystal.hide();
        return;
      }
      const { goal, left } = meteor;
      const close = 1 - Math.max(0, left) / METEORS.fallSeconds;
      const goesOut = isFalling ? 1 : Math.min(1, (METEORS.glowSeconds + left) / FADES);
      const beat = isStill ? 1 : 0.84 + 0.16 * Math.sin(time * 9 + i);
      // The ground lights up before the shard arrives. That is where to run.
      welcome
        .setPosition(goal.x, goal.y + 2)
        .setDisplaySize(110 + 90 * close, 26 + 16 * close)
        .setAlpha((0.2 + 0.6 * close ** 2) * goesOut * (isFalling ? beat : 1));

      // With less motion, nothing rushes through the picture. The shard just appears where it lands.
      const bob = isStill || isFalling ? 0 : Math.sin(time * 3.4 + i) * 4;
      const x = isStill ? goal.x : meteor.x;
      const y = (isStill ? goal.y - METEORS.rests : meteor.y) + bob;
      const light = (isStill ? close : 1) * goesOut;
      const turn = isStill ? 0 : isFalling ? time * 5 + i : Math.sin(time * 1.6 + i) * 0.14;
      crystal.place({ x, y, turn, alpha: light });
      const size = isFalling ? 168 : 128;
      halo.setPosition(x, y).setDisplaySize(size, size).setAlpha(0.72 * light * beat);
      tail.setPosition(x, y).setRotation(FLIES).setAlpha(0.9);
      if (leavesSpark && isFalling) this.leaveSpark(x, y);
    });
    for (const spark of this.sparks) this.drift(spark, seconds);
  }

  private leaveSpark(x: number, y: number): void {
    const spark = this.sparks[this.next];
    this.next = (this.next + 1) % SPARKS.count;
    if (!spark) return;
    const apart = (): number => (Math.random() - 0.5) * 18;
    Object.assign(spark, { x: x + apart(), y: y + apart(), sway: (Math.random() - 0.5) * 26, age: 0 });
  }

  private drift(spark: Spark, seconds: number): void {
    if (spark.age === Infinity) return;
    spark.age += seconds;
    const t = spark.age / SPARKS.seconds;
    spark.image.setVisible(t < 1);
    if (t >= 1) {
      spark.age = Infinity;
      return;
    }
    const size = 20 * (1 - t * 0.7);
    spark.image
      .setPosition(spark.x + spark.sway * t, spark.y + 16 * t * t)
      .setDisplaySize(size, size)
      .setAlpha(0.85 * (1 - t) ** 1.4);
  }
}

function addCrystal(kit: ArtKit, random: Random): Figure {
  const { width, height } = SIZE;
  const foot = { x: width / 2, y: height - 8 };
  const crystals = [makeCrystal(random, { x: foot.x + 7, y: foot.y - 2 }, 22, 0.2, 0.3), makeCrystal(random, foot, SHARDS.height + 6, 0.22, 0.1)];
  const { outline, net } = traceCrystals(crystals);
  return new Figure(kit, {
    width,
    height,
    depth: DEPTH.explorer + 4,
    outline,
    net,
    isSelfLit: true,
    draw: (context) => crystals.forEach((crystal) => paintCrystal(context, crystal, LOOK)),
  });
}

/** Wide and bright at the head, and thinner and thinner behind it. */
function paintTail(context: CanvasRenderingContext2D): void {
  const [width, height] = [TAIL.width / 2, TAIL.height / 2];
  const middle = height / 2;
  for (const [thick, color, solid] of [[1, '90, 240, 220', 0.3], [0.55, '140, 255, 236', 0.45], [0.22, '240, 255, 252', 0.95]] as const) {
    const light = context.createLinearGradient(0, 0, width, 0);
    light.addColorStop(0, `rgba(${color}, 0)`);
    light.addColorStop(0.55, `rgba(${color}, ${solid * 0.28})`);
    light.addColorStop(1, `rgba(${color}, ${solid})`);
    context.fillStyle = light;
    context.beginPath();
    context.moveTo(0, middle);
    context.quadraticCurveTo(width * 0.7, middle - middle * thick * 0.5, width - middle * thick, middle - middle * thick);
    context.arc(width - middle * thick, middle, middle * thick, -Math.PI / 2, Math.PI / 2);
    context.quadraticCurveTo(width * 0.7, middle + middle * thick * 0.5, 0, middle);
    context.fill();
  }
}
