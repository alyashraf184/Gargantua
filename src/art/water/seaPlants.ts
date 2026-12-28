import Phaser from 'phaser';
import { VIEW } from '../../config/tuning';
import type { Stretch } from '../../data/types';
import { css, rgb } from '../color';
import { HONEST } from '../honest';
import { DEPTH, type ArtKit, type Living, type Moment } from '../kit';
import { Random } from '../random';

/** Plants of the deep that bring their own lamps. We made them up. */
export interface SeaPlantLook {
  stalk: string;
  /** The colors of the lamps. Every plant has one of them. */
  lights: readonly string[];
}

const PICTURE = { width: 110, height: 130, foot: 122 };

interface Lamp {
  x: number;
  y: number;
  size: number;
}

/** A picture of one kind of plant: the plant itself, its wires, and only its light. */
interface Kind {
  plant: string;
  wire: string;
  light: string;
}

interface Plant {
  images: readonly Phaser.GameObjects.Image[];
  light: Phaser.GameObjects.Image;
  x: number;
  phase: number;
}

/** Plants stand in these stretches, so many of them in each. */
export type PlantBed = Stretch & { count: number; size: number };

export class SeaPlants implements Living {
  private readonly plants: readonly Plant[];

  constructor(
    private readonly kit: ArtKit,
    look: SeaPlantLook,
    beds: readonly PlantBed[],
  ) {
    const { scene, stage, planet, terrain } = kit;
    const random = new Random(`${planet.id} plants`);
    const kinds = [paintLilies, paintFan, paintBeads].flatMap((paint) =>
      look.lights.map((color) => makeKind(kit, random, look.stalk, color, paint)),
    );
    this.plants = beds.flatMap(({ from, to, count, size }) =>
      Array.from({ length: count }, (_, i) => {
        const x = from + ((i + random.between(0.15, 0.85)) / count) * (to - from);
        const kind = random.pick(kinds);
        const scale = size * random.between(0.6, 1.15);
        const flip = random.chance(0.5);
        const place = (image: Phaser.GameObjects.Image): Phaser.GameObjects.Image =>
          image
            .setOrigin(0.5, PICTURE.foot / PICTURE.height)
            .setPosition(x, terrain.groundY(x) + 3)
            .setScale(scale)
            .setFlipX(flip);
        return {
          images: [
            place(stage.addPainted(scene.add.image(0, 0, kind.plant), DEPTH.onLand)),
            place(stage.addHonest(scene.add.image(0, 0, kind.wire), DEPTH.onLand)),
          ],
          light: place(stage.addPainted(scene.add.image(0, 0, kind.light), DEPTH.glowing))
            .setBlendMode(Phaser.BlendModes.ADD),
          x,
          phase: random.between(0, 6.3),
        };
      }),
    );
  }

  update({ time, scrollX }: Moment): void {
    const isStill = this.kit.isStill();
    for (const { images, light, x, phase } of this.plants) {
      const isInView = x > scrollX - 100 && x < scrollX + VIEW.width + 100;
      const turn = isStill ? 0 : Math.sin(time * 0.8 + phase) * 0.07 + Math.sin(time * 0.33 + x * 0.01) * 0.05;
      for (const image of images) image.setVisible(isInView).setRotation(turn);
      light
        .setVisible(isInView)
        .setRotation(turn)
        .setAlpha(isStill ? 0.8 : 0.72 + 0.24 * Math.sin(time * 0.9 + phase * 2));
    }
  }
}

type PaintStalks = (random: Random, path: Path2D) => Lamp[];

function makeKind(kit: ArtKit, random: Random, stalk: string, color: string, paint: PaintStalks): Kind {
  const { width, height } = PICTURE;
  const stalks = new Path2D();
  const lamps = paint(random, stalks);
  const heads = new Path2D();
  for (const { x, y, size } of lamps) {
    heads.moveTo(x + size, y);
    heads.arc(x, y, size, 0, Math.PI * 2);
  }
  const { pictures } = kit;
  return {
    plant: pictures.paint(width, height, (context) => {
      context.lineCap = 'round';
      context.lineWidth = 3;
      context.strokeStyle = stalk;
      context.stroke(stalks);
      context.fillStyle = css(rgb(color), 0.8);
      context.fill(heads);
    }),
    wire: pictures.paint(width, height, (context) => {
      context.lineWidth = 1.2;
      context.globalAlpha = 0.6;
      context.strokeStyle = HONEST.net;
      context.stroke(stalks);
      context.stroke(heads);
    }),
    light: pictures.paint(width, height, (context) => {
      for (const { x, y, size } of lamps) {
        const reach = size * 4.2;
        const glow = context.createRadialGradient(x, y, 0, x, y, reach);
        for (const [at, solid] of [[0, 0.95], [0.2, 0.7], [0.45, 0.16], [1, 0]] as const) {
          glow.addColorStop(at, css(rgb(color), solid));
        }
        context.fillStyle = glow;
        context.fillRect(x - reach, y - reach, reach * 2, reach * 2);
      }
    }),
  };
}

/** A few bent stalks with one round lamp each. */
function paintLilies(random: Random, path: Path2D): Lamp[] {
  const { width, foot } = PICTURE;
  return Array.from({ length: 4 }, (_, i) => {
    const x = width / 2 + (i - 1.5) * 17 + random.between(-5, 5);
    const y = foot - random.between(48, 98);
    path.moveTo(width / 2 + (i - 1.5) * 5, foot);
    path.quadraticCurveTo(width / 2 + (i - 1.5) * 6, y + 20, x, y);
    return { x, y, size: random.between(3.4, 5.6) };
  });
}

/** A fan of thin branches with many tiny lamps at the tips. */
function paintFan(random: Random, path: Path2D): Lamp[] {
  const { width, foot } = PICTURE;
  const lamps: Lamp[] = [];
  for (let i = 0; i < 7; i++) {
    const angle = -Math.PI / 2 + (i - 3) * 0.24 + random.between(-0.05, 0.05);
    const reach = random.between(52, 82);
    const x = width / 2 + Math.cos(angle) * reach;
    const y = foot - 8 + Math.sin(angle) * reach;
    path.moveTo(width / 2, foot);
    path.quadraticCurveTo(width / 2 + Math.cos(angle) * reach * 0.2, y + reach * 0.35, x, y);
    lamps.push({ x, y, size: random.between(2, 3) });
  }
  return lamps;
}

/** Two long ribbons with lamps like beads. */
function paintBeads(random: Random, path: Path2D): Lamp[] {
  const { width, foot } = PICTURE;
  const lamps: Lamp[] = [];
  for (const side of [-1, 1]) {
    const tall = random.between(82, 104);
    path.moveTo(width / 2 + side * 5, foot);
    for (let t = 0.08; t <= 1; t += 0.08) {
      const x = width / 2 + side * (5 + t * 16) + Math.sin(t * 6 + side) * 6;
      const y = foot - tall * t;
      path.lineTo(x, y);
      if (t > 0.3) lamps.push({ x, y, size: 1.5 + t * 1.4 });
    }
  }
  return lamps.filter((_, i) => i % 2 === 0);
}
