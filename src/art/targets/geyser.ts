import Phaser from 'phaser';
import { MOVE } from '../../config/tuning';
import { relativeGravity } from '../../logic/gravity';
import { Agate, type AgateLook } from '../agate';
import { css, rgb } from '../color';
import { HONEST } from '../honest';
import { DEPTH, ringInWorld, type ArtKit, type DrawTarget } from '../kit';
import { addStone } from '../land';
import { Random } from '../random';

/** One sneeze and the rest after it, in seconds. */
const SPRAY = 2.6;
const REST = 2.9;
const DROPS = 150;
/** How high the fountain reaches, in pixels. */
const HEIGHT = 330;
const VENT_HEIGHT = 44;

const MOUND: AgateLook = {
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

/** A fountain of icy water that goes off again and again. */
export const drawGeyser: DrawTarget = ({ kit, x, y }) => {
  const { scene, stage, pictures, planet } = kit;
  const vent = { x: x + 42, y: y - VENT_HEIGHT };
  addStone(kit, new Agate(MOUND), moundAround(vent.x, y), DEPTH.targets);

  const gravity =
    relativeGravity(planet.massEarths.value, planet.radiusEarths.value) * MOVE.gravityAtOneG;
  const speed = Math.sqrt(2 * gravity * HEIGHT);
  const airTime = (2 * speed) / gravity;
  const random = new Random('geyser drops');
  const mist = pictures.paint(32, 32, (context) => {
    const light = context.createRadialGradient(16, 16, 0, 16, 16, 16);
    light.addColorStop(0, css(rgb('#ffffff'), 0.95));
    light.addColorStop(0.3, css(rgb('#d8f1ff'), 0.6));
    light.addColorStop(1, css(rgb('#a9dcf7'), 0));
    context.fillStyle = light;
    context.fillRect(0, 0, 32, 32);
  });
  const drops = Array.from({ length: DROPS }, (_, i) => ({
    image: stage.addPainted(
      scene.add.image(0, 0, mist).setBlendMode(Phaser.BlendModes.ADD).setAlpha(0),
      DEPTH.targets - 1,
    ),
    /** When it leaves the vent, counted from the start of a sneeze. */
    start: (i / DROPS) * SPRAY,
    power: 0.45 + 0.55 * random.next() ** 0.6,
    sideways: random.between(-1, 1) * random.between(6, 40),
    size: 6 + 22 * random.next() ** 2.2,
  }));
  const wires = addWireFountain(kit, vent, speed, gravity);

  /** 0 while it rests, 1 in the middle of a sneeze. */
  let strength = 0;
  return {
    ring: ringInWorld(vent.x, y - 46, 74),
    sound: { loop: 'geyser', strength: () => strength },
    update({ time }): void {
      const now = kit.isStill() ? SPRAY * 0.6 : time % (SPRAY + REST);
      const rising = Math.min(1, now / 0.35);
      const falling = Math.min(1, Math.max(0, (SPRAY + 0.5 - now) / 0.9));
      strength = kit.isStill() ? 0.6 : Math.min(rising, falling);
      wires.setAlpha(0.25 + strength * 0.75);
      for (const { image, start, power, sideways, size } of drops) {
        // Without motion the whole fountain hangs in the air like a photo.
        const age = kit.isStill() ? (start / SPRAY) * airTime * power : now - start;
        const life = age / (airTime * power);
        if (life < 0 || life > 1) {
          image.setAlpha(0);
          continue;
        }
        const up = speed * power * age - (gravity * age * age) / 2;
        image.setPosition(vent.x + sideways * age * (0.6 + life), vent.y - up);
        image.setAlpha(Math.min(1, life * 12) * (1 - life) ** 0.7 * 0.85);
        image.setDisplaySize(size * (0.7 + life * 1.5), size * (0.7 + life * 1.5));
      }
    },
  };
};

function moundAround(x: number, y: number): { x: number; y: number }[] {
  return [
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
}

/** The same fountain for Reality View: a few thin curves. */
function addWireFountain(
  { scene, stage, pictures }: ArtKit,
  vent: { x: number; y: number },
  speed: number,
  gravity: number,
): Phaser.GameObjects.Image {
  const width = 260;
  const height = HEIGHT + 30;
  const picture = pictures.paint(width, height, (context) => {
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
  return stage.addHonest(
    scene.add.image(vent.x, vent.y, picture).setOrigin(0.5, 1),
    DEPTH.targets - 1,
  );
}
