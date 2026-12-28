import type Phaser from 'phaser';
import { FlareLight, paintShadeSign, SHADE_SIGN } from '../art/adventure/flareLight';
import { DEPTH, type PictureKit, type ScreenSpot } from '../art/kit';
import { FLIGHT_FLARE } from '../config/flightTuning';
import type { FlareWatch } from '../logic/flight/flareWatch';
import type { Rock } from '../logic/flight/rockField';

/** The shade reaches from the giant to the left edge of the picture, wherever the giant is. */
const LENGTH = 1_700;
const PICTURE = { width: 512, height: 128 };
/** The night side of the giant gets dark slowly. After that, the shade is as dark as it gets. */
const DAWN = 0.09;
/** A small person below a roof hovers here, and never too close to the giant. */
const SIGN = { x: 610, fromGiant: 210 };

interface Shade {
  giant: Rock;
  band: Phaser.GameObjects.Image;
  sign: Phaser.GameObjects.Image;
}

/**
 * A flare in space: the star bursts, and only the shade behind a giant rock stays
 * dark. The flare is real, but the rock is not. So there is no shade in Reality View.
 */
export class ShadeArt {
  private readonly light: FlareLight;
  private readonly shades: readonly Shade[];

  constructor(
    private readonly kit: PictureKit,
    rocks: readonly Rock[],
    flares: FlareWatch,
    star: () => ScreenSpot,
  ) {
    const { scene, stage, pictures } = kit;
    this.light = new FlareLight(kit, flares, FLIGHT_FLARE.warningSeconds, star);
    const dark = pictures.paintSoft(PICTURE.width, PICTURE.height, paintBand);
    const sign = pictures.paint(SHADE_SIGN, SHADE_SIGN, paintShadeSign);
    this.shades = rocks
      .filter(({ plan }) => plan.size === 'giant')
      .map((giant) => ({
        giant,
        band: stage.addPainted(scene.add.image(0, 0, dark).setOrigin(1, 0.5).setVisible(false), DEPTH.air - 2),
        sign: stage.addPainted(scene.add.image(0, 0, sign).setVisible(false), DEPTH.marks),
      }));
  }

  /** @param distance how far the ship has come, which is also the left edge of the view */
  update(seconds: number, time: number, distance: number): void {
    this.light.update(seconds);
    const { alarm, light } = this.light;
    const isStill = this.kit.isStill();
    this.shades.forEach(({ giant, band, sign }, i) => {
      const { radius } = giant.plan;
      const x = giant.x - distance;
      const isShown = alarm > 0.01 && x > -radius && x < LENGTH;
      band
        .setVisible(isShown)
        // It begins on the side that still sees the star.
        .setPosition(giant.x + radius * 0.35, giant.y)
        .setDisplaySize(LENGTH, radius * 2)
        .setAlpha(Math.min(1, alarm * 0.75 + light * 0.25));
      const signX = Math.min(SIGN.x, x - SIGN.fromGiant);
      const bob = isStill ? 0 : Math.sin(time * 3 + i) * 5;
      sign
        .setVisible(isShown && signX > 40)
        .setPosition(distance + signX, giant.y + bob)
        .setAlpha(Math.min(1, alarm * 1.6));
    });
  }
}

/** Darkest in the middle and soft at both edges, just as wide as the shade in the rules. */
function paintBand(context: CanvasRenderingContext2D): void {
  const { width, height } = PICTURE;
  const across = context.createLinearGradient(0, 0, 0, height);
  const { shadeShare } = FLIGHT_FLARE;
  const edge = (1 - shadeShare) / 2;
  for (const [at, solid] of [[0, 0], [edge * 0.5, 0.18], [edge, 0.52], [edge * 1.8, 0.66], [0.5, 0.7]] as const) {
    across.addColorStop(at, `rgba(12, 7, 30, ${solid})`);
    across.addColorStop(1 - at, `rgba(12, 7, 30, ${solid})`);
  }
  context.fillStyle = across;
  context.fillRect(0, 0, width, height);

  const along = context.createLinearGradient(0, 0, width, 0);
  along.addColorStop(1 - DAWN, '#000000');
  along.addColorStop(1 - DAWN * 0.45, 'rgba(0, 0, 0, 0.5)');
  along.addColorStop(1, 'rgba(0, 0, 0, 0)');
  context.globalCompositeOperation = 'destination-in';
  context.fillStyle = along;
  context.fillRect(0, 0, width, height);
}
