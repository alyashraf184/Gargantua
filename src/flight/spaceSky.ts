import type Phaser from 'phaser';
import { DEPTH, type PictureKit, type ScreenSpot } from '../art/kit';
import { Random } from '../art/random';
import { VIEW } from '../config/tuning';
import { systemOf } from '../data/planets';
import type { Planet } from '../data/types';
import { between, ramp } from '../logic/ease';
import type { Point } from '../logic/lens';
import { ARRIVAL, starRadiusFrom } from '../space/arrival';
import { addDeepField, DeepFieldView } from '../space/deepField';
import { Marble } from '../space/marble';
import { mixDust, OPEN_SPACE, SKY_NEAR } from '../space/skyColors';
import { addStarDisc } from '../space/starDisc';

/** Where the star and the planet are during the flight: far ahead. */
const FAR_STAR: Point & { size: number } = { x: 1150, y: 316, size: 0.3 };
const FAR_PLANET: Point & { radius: number } = { x: 1206, y: 404, radius: 5 };
/** The planet comes closer during this last part of the way, in pixels. */
const APPROACH = 1_150;
/** The sky behind everything moves this much slower than the rocks. */
const SKY_SPEED = 0.1;
/** The stars turn into short lines at full speed. */
const TRAILS = 7;

/** Tiny rocks far behind the real ones. They are darker, and nothing can touch them. */
const FAR_ROCKS = { count: 34, room: 40, layers: [0.16, 0.3, 0.45] } as const;
const FAR_TINT: Readonly<Record<Planet['terrain'], number>> = {
  twilight: 0x7a5468,
  ice: 0x54739f,
  lava: 0x7d5248,
  storm: 0x557f7c,
  deep: 0x5e7fa0,
  bare: 0x7c5650,
  floes: 0x5f8f96,
  ash: 0x7d6a5c,
  blue: 0x5474b4,
};
/** Size of the picture of a planet nobody has ever seen up close. */
const DISC = 540;

interface FarRock extends Point {
  image: Phaser.GameObjects.Image;
  speed: number;
}

/** Everything behind the rocks: stars, dust, the star ahead, and the planet that comes closer. */
export class SpaceSky {
  private readonly view = new DeepFieldView();
  private readonly star: Phaser.GameObjects.Shader;
  private readonly starRadius: number;
  private readonly planet: Marble;
  /** What telescopes really know: a dark ball of this size crosses its star. */
  private readonly disc: Phaser.GameObjects.Image;
  private readonly farRocks: readonly FarRock[];

  /** @param crumbs pictures of small rocks */
  constructor(
    private readonly kit: PictureKit,
    private readonly destination: Planet,
    crumbs: readonly string[],
  ) {
    const { scene, stage, pictures, isStill } = kit;
    Object.assign(this.view, { twinkle: 0, dust: 1.5, stars: 1.15 });
    stage.addPainted(addDeepField(scene, this.view).setScrollFactor(0), DEPTH.sky);

    this.starRadius = starRadiusFrom(destination);
    const kelvin = systemOf(destination).starTemperatureK.value;
    // Its light is real, and so is its color. That is why Reality View shows it, too.
    this.star = stage.addMeasured(addStarDisc(scene, FAR_STAR, this.starRadius, kelvin, isStill), DEPTH.skyObjects);
    this.star.setScrollFactor(0);
    this.planet = new Marble(scene, destination, FAR_PLANET, FAR_PLANET.radius);
    stage.addPainted(this.planet.shader.setScrollFactor(0), DEPTH.skyObjects + 2);
    const disc = pictures.paint(DISC, DISC, paintDisc);
    this.disc = stage.addHonest(scene.add.image(0, 0, disc).setScrollFactor(0), DEPTH.skyObjects + 2);

    const random = new Random('far rocks');
    this.farRocks = Array.from({ length: FAR_ROCKS.count }, (_, i) => {
      const speed = FAR_ROCKS.layers[i % FAR_ROCKS.layers.length];
      const image = scene.add
        .image(0, 0, random.pick(crumbs))
        .setScrollFactor(0)
        .setScale((0.12 + speed * 0.75) * random.between(0.6, 1.1))
        .setRotation(random.between(0, 6.3))
        .setTint(FAR_TINT[destination.terrain])
        .setAlpha(0.4 + speed);
      return {
        // Behind the star and the planet, or they would look like dirt on them.
        image: stage.addPainted(image, DEPTH.sky + 1),
        speed,
        x: random.between(0, VIEW.width + FAR_ROCKS.room * 2),
        y: random.between(20, VIEW.height - 20),
      };
    });
  }

  /** Where the star is on the screen right now. */
  spot(): ScreenSpot {
    return { x: this.star.x, y: this.star.y, radius: this.starRadius * this.star.scaleX };
  }

  /** The same for the planet. */
  planetSpot(): ScreenSpot {
    const { x, y } = this.disc;
    return { x, y, radius: this.disc.displayWidth / 2 };
  }

  /**
   * @param distance how far the ship has come
   * @param length how long the whole way is
   * @param pace the speed of the ship, compared with its usual one
   */
  update(distance: number, length: number, pace: number): void {
    const { view, kit, destination } = this;
    const progress = Math.min(1, distance / length);
    const nearness = ramp(distance, length - APPROACH, length);
    view.scroll.x = distance * SKY_SPEED;
    view.stretch = kit.isStill() ? 1 : 1 + (TRAILS - 1) * pace ** 2;
    view.dustColors = mixDust(OPEN_SPACE, SKY_NEAR[destination.terrain], 0.3 + 0.55 * progress);

    const slide = (1 - nearness) ** 2;
    this.star
      .setPosition(between(ARRIVAL.star.x, FAR_STAR.x, slide), between(ARRIVAL.star.y, FAR_STAR.y, slide))
      // It grows a little all the way, and faster at the end.
      .setScale(between(FAR_STAR.size + 0.2 * progress, 1, nearness ** 1.5));
    const place = {
      x: between(ARRIVAL.planet.x, FAR_PLANET.x, slide),
      y: between(ARRIVAL.planet.y, FAR_PLANET.y, slide),
    };
    const radius = between(FAR_PLANET.radius + 7 * progress, ARRIVAL.planetRadius, nearness ** 2.2);
    this.planet.shader.setPosition(place.x, place.y);
    this.planet.setRadius(radius).lightFrom(this.star);
    this.planet.spin = kit.isStill() ? 0 : 0.05;
    this.disc.setPosition(place.x, place.y).setDisplaySize(radius * 2, radius * 2);

    for (const { image, speed, x, y } of this.farRocks) {
      const lap = VIEW.width + FAR_ROCKS.room * 2;
      const along = (((x - distance * speed) % lap) + lap) % lap;
      image.setPosition(along - FAR_ROCKS.room, y);
    }
  }
}

/** A black ball with a thin, bright edge. Its size was measured, but nobody knows its face. */
function paintDisc(context: CanvasRenderingContext2D): void {
  const middle = DISC / 2;
  context.beginPath();
  context.arc(middle, middle, middle - 4, 0, Math.PI * 2);
  context.fillStyle = '#02020a';
  context.fill();
  context.lineWidth = 4;
  context.strokeStyle = '#e9d9b8';
  context.stroke();
}
