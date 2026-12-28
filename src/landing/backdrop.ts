import Phaser from 'phaser';
import { createGlow } from '../art/glow';
import type { Pen } from '../art/paintTexture';
import { Star } from '../art/star';
import { STAR_LOOKS } from '../art/starLooks';
import { VIEW } from '../config/tuning';
import type { Planet } from '../data/types';
import { sharpnessOf } from '../view';
import { paintStone } from './agate';
import type { LandingLook, RidgeLook } from './looks';
import { paintAir, paintPlanetDisc, paintStars } from './sky';

/** What the backdrop needs to know in every frame. */
export interface BackdropView {
  /** How far the view is above the place where it ends up after landing. */
  climb: number;
  /** The middle of the view, left (-) or right (+) of the landing spot. */
  side: number;
  /** 0 high up, 1 on the ground. The air glows more the closer you get. */
  closeness: number;
  /** With reduced motion the far land moves as one calm picture. */
  calm: boolean;
}

/** The sky and the land behind the ship. The ground surface is at y = 0. */
export interface Backdrop {
  update(view: BackdropView): void;
  /** Removes the pictures from memory. */
  destroy(): void;
}

/** The view zooms out a little up high, so everything is painted larger than the screen. */
const WIDE = { width: 1560, height: 880 };
const CENTER = { x: VIEW.width / 2, y: VIEW.height / 2 };
/** How far the ground picture reaches to the left and right, above and below y = 0. */
const GROUND = { reach: 1260, above: 170, below: 270 };

/** Something that slowly comes into place while the ship goes down. */
interface MovingLayer {
  object: Phaser.GameObjects.Image | Phaser.GameObjects.Shader;
  y: number;
  nearness: number;
}

export function createBackdrop(
  scene: Phaser.Scene,
  terrain: Planet['terrain'],
  look: LandingLook,
  isCalm: () => boolean,
): Backdrop {
  const painted: string[] = [];
  /** The size of one dot on this screen, in our pixels. Things nearby are painted that finely. */
  const fine = 1 / sharpnessOf(scene);

  /** Paint a picture dot by dot. One dot covers `dot` pixels on screen. */
  const paint = (name: string, width: number, height: number, dot: number, painter: (pen: Pen) => void) => {
    const key = `landing-${name}`;
    if (scene.textures.exists(key)) scene.textures.remove(key);
    const texture = scene.textures.createCanvas(key, Math.ceil(width / dot), Math.ceil(height / dot));
    if (!texture) throw new Error(`Could not create the picture "${key}".`);
    painter(texture.context);
    texture.refresh();
    painted.push(key);
    return scene.add.image(0, 0, key).setScale(dot).setScrollFactor(0);
  };

  const layers: MovingLayer[] = [];
  const addLayer = (object: MovingLayer['object'], y: number, nearness: number): void => {
    layers.push({ object, y, nearness });
  };

  // Space, with its stars.
  paint('space', WIDE.width, WIDE.height, fine, (pen) => {
    pen.scale(1 / fine, 1 / fine);
    const gradient = pen.createLinearGradient(0, 0, 0, WIDE.height);
    gradient.addColorStop(0, look.space.top);
    gradient.addColorStop(1, look.space.bottom);
    pen.fillStyle = gradient;
    pen.fillRect(0, 0, WIDE.width, WIDE.height);
    paintStars(pen, WIDE, look.space.stars, look.seed);
  }).setPosition(CENTER.x, CENTER.y);

  const air = paint('air', WIDE.width, WIDE.height, 2, (pen) => paintAir(pen, look.air, look.seed));

  const { star } = look;
  const addGlow = (x: number, y: number, width: number, height: number, alpha: number): void => {
    const glow = createGlow(scene, star.glow, x);
    scene.add.existing(glow.setDisplaySize(width, height).setAlpha(alpha).setScrollFactor(0));
    addLayer(glow, y, 0.03);
  };
  addGlow(star.x, star.y, star.radius * 9, star.radius * 7, 0.42);
  const disc = new Star(scene, { ...STAR_LOOKS[terrain], radius: star.radius }, isCalm);
  addLayer(disc.shape.setX(star.x).setScrollFactor(0), star.y, 0.03);

  look.neighbors.forEach((planet, i) => {
    const size = planet.radius * 2 + 2;
    const image = paint(`neighbor-${i}`, size, size, 0.5, (pen) =>
      paintPlanetDisc(pen, planet.color, (star.x - planet.x) / 500, (star.y - planet.y) / 500, look.seed + i),
    );
    image.x = planet.x;
    addLayer(image, planet.y, 0.03);
  });

  look.ridges.forEach((ridge, i) => addLayer(addRidge(ridge, i), ridge.y, ridge.nearness));
  // Light from the star that hangs in the air just above the horizon.
  addGlow(star.x, look.ridges[0]?.y ?? 0, 1500, 260, 0.2);

  function addRidge(ridge: RidgeLook, i: number): Phaser.GameObjects.Image {
    const above = 150;
    const width = WIDE.width + 900 * ridge.nearness;
    const dotSize = i === 0 ? 2 * fine : fine;
    const image = paint(`ridge-${i}`, width, above + 300, dotSize, (pen) =>
      paintStone(
        pen,
        { ...look, haze: { color: look.haze, top: ridge.hazeTop, bottom: ridge.hazeBottom } },
        (x) => above - ridge.outline(x - width / 2),
        { dot: dotSize, layerScale: 0.45 + ridge.nearness, seed: look.seed + i + 1 },
      ),
    );
    return image.setOrigin(0.5, above / (above + 300));
  }

  const { ground } = look;
  if (ground) {
    paint('ground', GROUND.reach * 2, GROUND.above + GROUND.below, fine, (pen) =>
      paintStone(
        pen,
        { ...look, haze: { color: look.haze, top: 0, bottom: 0.04 } },
        (x) => GROUND.above - ground(x - GROUND.reach),
        { dot: fine, layerScale: 1.15, seed: look.seed },
      ),
    )
      .setScrollFactor(1)
      .setOrigin(0.5, GROUND.above / (GROUND.above + GROUND.below));
  }

  return {
    update({ climb, side, closeness, calm }) {
      air.setPosition(CENTER.x, CENTER.y + (1 - closeness) * 210).setAlpha(0.5 + 0.5 * closeness);
      // Seen from up high the land is still in the dark of space.
      const daylight = Math.round(255 * (0.6 + 0.4 * closeness));
      for (const { object, y, nearness } of layers) {
        const speed = calm ? Math.min(nearness, 0.13) : nearness;
        object.y = y + climb * speed;
        const isSky = nearness < 0.1;
        if (isSky || object instanceof Phaser.GameObjects.Shader) continue;
        object.x = CENTER.x - side * speed;
        object.setTint(Phaser.Display.Color.GetColor(daylight, daylight, daylight));
      }
    },
    destroy() {
      for (const key of painted) scene.textures.remove(key);
    },
  };
}
