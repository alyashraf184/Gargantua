import type Phaser from 'phaser';
import { FLARE } from '../../config/adventureTuning';
import type { Stretch } from '../../data/types';
import type { Rhythm } from '../../logic/adventure/rhythm';
import type { Shadows } from '../../logic/adventure/shadows';
import { DEPTH, type ArtKit, type Living, type Moment, type ScreenSpot } from '../kit';
import { FlareLight, paintShadeSign, SHADE_SIGN } from './flareLight';

/** How high the shade reaches above the ground in the picture. */
const HEIGHT = 118;
/** The shade is painted in this many thin layers, so it has no visible edge. */
const LAYERS = 20;
/** Both ends of a shade get softer, and lower, over this many pixels. */
const SOFT_ENDS = 34;
const ROUND_ENDS = 90;
/** Below a roof that is always there, it is dark anyway. */
const UNDER_SHELTERS = 0.4;

interface Shade {
  image: Phaser.GameObjects.Image;
  sign: Phaser.GameObjects.Image;
  signY: number;
  darkness: number;
}

/** A flare on a planet: everything turns bright, and only the shadows stay dark. */
export class FlareArt implements Living {
  private readonly shades: readonly Shade[];
  private readonly light: FlareLight;

  constructor(
    private readonly kit: ArtKit,
    flares: Rhythm,
    shadows: Shadows,
    star: () => ScreenSpot,
  ) {
    const { scene, stage, pictures, terrain, planet } = kit;
    this.light = new FlareLight(kit, flares, FLARE.warningSeconds, star);
    const sign = pictures.paint(SHADE_SIGN, SHADE_SIGN, paintShadeSign);
    this.shades = shadows.places.map((place) => {
      const middle = (place.from + place.to) / 2;
      const isShelter = planet.layout.shelters.some(({ from, to }) => middle > from && middle < to);
      return {
        image: stage.addMeasured(addShade(kit, place), DEPTH.air - 2),
        sign: stage.addMeasured(scene.add.image(middle, 0, sign), DEPTH.marks),
        signY: terrain.groundY(middle) - 158,
        darkness: isShelter ? UNDER_SHELTERS : 1,
      };
    });
    this.show();
  }

  update({ seconds, time }: Moment): void {
    this.light.update(seconds);
    this.show(time);
  }

  private show(time = 0): void {
    const { alarm, light } = this.light;
    const isStill = this.kit.isStill();
    this.shades.forEach(({ image, sign, signY, darkness }, i) => {
      const bob = isStill ? 0 : Math.sin(time * 3 + i) * 5;
      image.setVisible(alarm > 0.01).setAlpha(darkness * Math.min(1, alarm * 0.75 + light * 0.25));
      sign.setVisible(alarm > 0.01).setY(signY + bob).setAlpha(Math.min(1, alarm * 1.6));
    });
  }
}

/** Darkness along the ground that gets softer toward the top and both ends. */
function addShade({ scene, pictures, terrain }: ArtKit, { from, to }: Stretch): Phaser.GameObjects.Image {
  const levels: number[] = [];
  for (let x = from; x <= to; x += 4) levels.push(terrain.groundY(x));
  const top = Math.min(...levels) - HEIGHT;
  const width = to - from;
  // Lower at both ends, like a little hill of darkness.
  const swell = (i: number): number => {
    const inside = Math.min(1, Math.min(i * 4, width - i * 4) / Math.min(ROUND_ENDS, width / 2));
    return Math.sqrt(1 - (1 - inside) ** 2);
  };
  const height = Math.max(...levels) + 10 - top;
  const picture = pictures.paintSoft(width, height, (context) => {
    for (let layer = 0; layer < LAYERS; layer++) {
      context.beginPath();
      context.moveTo(0, height);
      const reach = HEIGHT * (1 - layer / LAYERS);
      levels.forEach((level, i) => context.lineTo(i * 4, level - top - reach * swell(i)));
      context.lineTo(width, height);
      context.closePath();
      context.fillStyle = 'rgba(30, 15, 62, 0.075)';
      context.fill();
    }
    context.globalCompositeOperation = 'destination-in';
    const ends = context.createLinearGradient(0, 0, width, 0);
    const soft = Math.min(0.45, SOFT_ENDS / width);
    ends.addColorStop(0, 'rgba(0, 0, 0, 0)');
    ends.addColorStop(soft, '#000');
    ends.addColorStop(1 - soft, '#000');
    ends.addColorStop(1, 'rgba(0, 0, 0, 0)');
    context.fillStyle = ends;
    context.fillRect(0, 0, width, height);
  });
  return scene.add.image(from, top, picture).setOrigin(0);
}
