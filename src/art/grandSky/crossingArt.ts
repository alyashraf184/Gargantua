import type Phaser from 'phaser';
import { systemOf } from '../../data/planets';
import { ramp } from '../../logic/ease';
import { shareCovered } from '../../logic/neighbors';
import { DEPTH, type ArtKit, type ScreenSpot } from '../kit';
import { paintNightSide } from '../nightSide';
import { keepBright } from '../selfLit';
import { Corona } from './corona';

/** The way of the planet begins and ends this many star radii from the middle. */
const FAR = 1.6;
/** It does not cross exactly in the middle, and its way is slightly tilted. */
const PATH = { height: -0.16, tilt: 0.13 };
/**
 * The first drawing of the corona takes a moment, because the graphics card has to
 * get ready for it. So it is drawn a few times while the curtain is still closed.
 */
const WARM_UPS = 4;
/** With less motion, the planet simply stands here. */
const STILL_AT = 0.3;

/** Another planet moves across the star, and we see the light around the star for once. */
export class CrossingArt {
  private readonly corona: Corona;
  private readonly planet: Phaser.GameObjects.Image;
  private drawings = 0;
  /** How much of the light the planet really takes away right now. */
  covered = 0;

  constructor(
    private readonly kit: ArtKit,
    private readonly star: () => ScreenSpot,
  ) {
    const { scene, stage, pictures, isStill } = kit;
    this.corona = new Corona(scene, star().radius, isStill);
    stage.addPainted(this.corona.shape.setScrollFactor(0).setVisible(false), DEPTH.skyObjects + 1);
    this.planet = stage.addMeasured(
      keepBright(scene.add.image(0, 0, paintNightSide(pictures)).setScrollFactor(0).setVisible(false)),
      DEPTH.skyObjects + 2,
    );
  }

  /** Where a name tag can point to, as long as the planet is there. */
  get spot(): ScreenSpot | undefined {
    const { planet } = this;
    return planet.visible ? { x: planet.x, y: planet.y, radius: planet.displayWidth / 2 } : undefined;
  }

  /**
   * @param name of the planet that crosses
   * @param passage from -1 to 1, or undefined while nobody is there
   * @param glow how bright the corona is, from 0 to 1
   */
  update(name: string, passage: number | undefined, glow: number): void {
    const { corona, planet, kit } = this;
    const star = this.star();
    this.drawings++;
    corona.shape.setVisible(glow > 0.003 || this.drawings <= WARM_UPS).setPosition(star.x, star.y);
    // It grows out of the star, so its first light is a thin line around the edge.
    corona.strength = glow ** 1.6;
    corona.pearl.strength = 0;
    this.covered = 0;
    planet.setVisible(passage !== undefined);
    if (passage === undefined) return;

    const share = shareCovered(kit.planet, systemOf(kit.planet), name);
    const width = Math.sqrt(share);
    const across = (kit.isStill() ? STILL_AT : passage) * FAR;
    const height = PATH.height + PATH.tilt * across;
    const away = Math.hypot(across, height);
    // It melts away as it leaves the bright disc behind it. In the dark, it still stands in front of the corona.
    const alone = ramp(1 + width * 1.1 - away, 0, width);
    const seen = kit.isStill() ? ramp(1 - Math.abs(passage), 0, 0.2) : Math.max(alone, glow * ramp(FAR - away, 0, 0.3));
    this.covered = share * ramp(1 + width - away, 0, width * 2);
    planet
      .setVisible(seen > 0)
      .setPosition(star.x + across * star.radius, star.y + height * star.radius)
      .setDisplaySize(star.radius * 2 * width, star.radius * 2 * width)
      .setAlpha(seen);
    if (kit.isStill() || passage < 0) return;
    // The pearl lights up slowly where the planet touches the edge, and fades slowly.
    const edge = Math.sqrt(1 - height * height);
    corona.pearl.x = edge;
    corona.pearl.y = height;
    corona.pearl.strength = ramp(across, edge - width * 0.7, edge + width * 0.9) * (1 - ramp(across, edge + width, FAR));
  }
}
