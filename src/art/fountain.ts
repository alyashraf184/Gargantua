import Phaser from 'phaser';
import { MOVE } from '../config/tuning';
import { relativeGravity } from '../logic/gravity';
import { Agate, type AgateLook } from './agate';
import { css, rgb } from './color';
import { HONEST } from './honest';
import { DEPTH, type ArtKit } from './kit';
import { addStone } from './land';
import { Random } from './random';

export interface FountainLook {
  /** How high it reaches, in pixels. */
  height: number;
  /** One spray lasts this long. */
  seconds: number;
  drops: number;
  /** From the bright middle of a drop to its edge. */
  colors: readonly [string, string, string];
}

/** The mouth of a small vent is this far above the ground. */
export const VENT_HEIGHT = 44;

/** Drops that shoot out of the ground, rise, and fall again like everything else here. */
export class Fountain {
  private readonly drops: readonly {
    image: Phaser.GameObjects.Image;
    /** When it leaves the vent, counted from the start of a spray. */
    start: number;
    power: number;
    sideways: number;
    size: number;
  }[];
  private readonly wires: Phaser.GameObjects.Image;
  private readonly speed: number;
  private readonly gravity: number;

  constructor(
    private readonly kit: ArtKit,
    private readonly vent: { x: number; y: number },
    private readonly look: FountainLook,
  ) {
    const { scene, stage, pictures, planet } = kit;
    this.gravity = relativeGravity(planet.massEarths.value, planet.radiusEarths.value) * MOVE.gravityAtOneG;
    this.speed = Math.sqrt(2 * this.gravity * look.height);
    const [bright, middle, edge] = look.colors;
    const mist = pictures.paint(32, 32, (context) => {
      const light = context.createRadialGradient(16, 16, 0, 16, 16, 16);
      light.addColorStop(0, css(rgb(bright), 0.95));
      light.addColorStop(0.3, css(rgb(middle), 0.6));
      light.addColorStop(1, css(rgb(edge), 0));
      context.fillStyle = light;
      context.fillRect(0, 0, 32, 32);
    });
    const random = new Random(`geyser drops ${vent.x}`);
    this.drops = Array.from({ length: look.drops }, (_, i) => ({
      image: stage.addPainted(
        scene.add.image(0, 0, mist).setBlendMode(Phaser.BlendModes.ADD).setVisible(false),
        DEPTH.targets - 1,
      ),
      start: (i / look.drops) * look.seconds,
      power: 0.45 + 0.55 * random.next() ** 0.6,
      sideways: random.between(-1, 1) * random.between(6, 40),
      size: 6 + 22 * random.next() ** 2.2,
    }));
    this.wires = this.addWires();
  }

  /**
   * @param now seconds since the latest spray began
   * @returns how strong it is, from 0 to 1
   */
  update(now: number): number {
    const { kit, vent, speed, gravity, look } = this;
    const isStill = kit.isStill();
    const airTime = (2 * speed) / gravity;
    const rising = Math.min(1, now / 0.35);
    const falling = Math.min(1, Math.max(0, (look.seconds + 0.5 - now) / 0.9));
    const strength = Math.min(rising, falling);
    this.wires.setAlpha(0.25 + strength * 0.75);
    for (const { image, start, power, sideways, size } of this.drops) {
      // Without motion the whole fountain hangs in the air like a photo.
      const isFrozen = isStill && strength > 0;
      const age = isFrozen ? (start / look.seconds) * airTime * power : now - start;
      const life = age / (airTime * power);
      const isThere = life >= 0 && life <= 1 && !(isStill && !isFrozen);
      image.setVisible(isThere);
      if (!isThere) continue;
      const up = speed * power * age - (gravity * age * age) / 2;
      const spread = size * (0.7 + life * 1.5);
      image
        .setPosition(vent.x + sideways * age * (0.6 + life), vent.y - up)
        .setAlpha(Math.min(1, life * 12) * (1 - life) ** 0.7 * 0.85)
        .setDisplaySize(spread, spread);
    }
    return strength;
  }

  /** The same fountain for Reality View: a few thin curves. */
  private addWires(): Phaser.GameObjects.Image {
    const { speed, gravity, vent, kit } = this;
    const width = 260;
    const height = this.look.height + 30;
    const picture = kit.pictures.paint(width, height, (context) => {
      context.lineWidth = 1.2;
      for (const [sideways, power] of [[-34, 0.72], [-22, 0.86], [-9, 1], [9, 1], [22, 0.88], [34, 0.7]]) {
        const airTime = (2 * speed * power) / gravity;
        context.beginPath();
        for (let t = 0; t <= airTime; t += airTime / 40) {
          const spread = sideways * t * (0.6 + t / airTime);
          context.lineTo(width / 2 + spread, height - speed * power * t + (gravity * t * t) / 2);
        }
        context.strokeStyle = css(rgb(HONEST.edge), 0.7);
        context.stroke();
      }
    });
    const image = kit.scene.add.image(vent.x, vent.y, picture).setOrigin(0.5, 1);
    return kit.stage.addHonest(image, DEPTH.targets - 1);
  }
}

/** The little hill around the mouth of a geyser. x, y is the middle of its foot. */
export function addVent(kit: ArtKit, look: AgateLook, x: number, y: number): { x: number; y: number } {
  const points = [
    { x: x - 78, y: y + 8 },
    { x: x - 70, y: y - 5 },
    { x: x - 46, y: y - 15 },
    { x: x - 27, y: y - 32 },
    { x: x - 15, y: y - VENT_HEIGHT - 2 },
    { x: x - 7, y: y - VENT_HEIGHT + 5 },
    { x: x + 7, y: y - VENT_HEIGHT + 6 },
    { x: x + 17, y: y - VENT_HEIGHT - 1 },
    { x: x + 30, y: y - 29 },
    { x: x + 50, y: y - 13 },
    { x: x + 72, y: y - 4 },
    { x: x + 80, y: y + 8 },
  ];
  addStone(kit, new Agate(look), points, DEPTH.targets);
  return { x, y: y - VENT_HEIGHT };
}

export const ICE_VENT: AgateLook = {
  seed: 'geyser mound',
  layers: ['#7fb9dc', '#4a82b8', '#b9e2f2', '#5f74b8', '#d9f2fb', '#3c669f'],
  thickness: [2, 8],
  seam: '#ffffff',
  seamGlow: 0.3,
  crust: '#f2faff',
  crustDepth: 5,
  rim: 4,
  crumble: 0,
  deep: '#1d3b70',
  deepAt: 400,
  waves: { height: 10, width: 60 },
  light: { color: '#cfeaff', x: 0.6, y: -0.8, strength: 0.4 },
};
