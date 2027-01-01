import type Phaser from 'phaser';
import { DEPTH, type PictureKit, type ScreenSpot } from '../art/kit';
import { Random } from '../art/random';
import { VIEW } from '../config/tuning';
import { systemOf } from '../data/planets';
import type { Planet } from '../data/types';
import { ramp } from '../logic/ease';
import { starColor } from '../logic/starColor';
import { approachAt } from '../logic/flight/approach';
import type { Point } from '../logic/lens';
import { starRadiusFrom } from '../space/starRadius';
import { addDeepField, DeepFieldView } from '../space/deepField';
import { airColorOf, Marble } from '../space/marble';
import { mixDust, OPEN_SPACE, SKY_NEAR } from '../space/skyColors';
import { addStarDisc } from '../space/starDisc';
import { createGlow } from '../art/glow';
import { SpeedLines } from './speedLines';

/** The sky behind everything moves this much slower than the rocks. */
const SKY_SPEED = 0.1;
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
  private readonly lines: SpeedLines;
  /** The air of the planet lights up the space around it. */
  private readonly haze: Phaser.GameObjects.Image;
  /** The light of the star, as soon as it stands right at the edge of the planet. */
  private readonly glare: readonly Phaser.GameObjects.Image[];

  /** @param crumbs pictures of small rocks */
  constructor(
    private readonly kit: PictureKit,
    private readonly destination: Planet,
    crumbs: readonly string[],
  ) {
    const { scene, stage, pictures, isStill } = kit;
    Object.assign(this.view, { twinkle: 0, dust: 1.2, stars: 1.1 });
    stage.addPainted(addDeepField(scene, this.view).setScrollFactor(0), DEPTH.sky);

    this.starRadius = starRadiusFrom(destination);
    const kelvin = systemOf(destination).starTemperatureK.value;
    // Its light is real, and so is its color. That is why Reality View shows it, too.
    const { star, planet } = approachAt(0, Infinity);
    this.star = stage.addMeasured(addStarDisc(scene, star, this.starRadius, kelvin, isStill), DEPTH.skyObjects);
    this.star.setScrollFactor(0);
    this.planet = new Marble(scene, destination, planet, planet.radius);
    stage.addPainted(this.planet.shader.setScrollFactor(0), DEPTH.skyObjects + 2);
    const disc = pictures.paint(DISC, DISC, paintDisc);
    this.disc = stage.addHonest(scene.add.image(0, 0, disc).setScrollFactor(0), DEPTH.skyObjects + 2);

    const colorOf = ([r, g, b]: readonly number[]): number => (Math.round(r) << 16) + (Math.round(g) << 8) + Math.round(b);
    this.haze = stage.addPainted(createGlow(scene, colorOf(airColorOf(destination))).setScrollFactor(0), DEPTH.skyObjects + 1);
    const light = colorOf(starColor(kelvin).map((part) => part * 255));
    this.glare = [0, 1].map(() => stage.addPainted(createGlow(scene, light).setScrollFactor(0), DEPTH.skyObjects + 3));
    this.lines = new SpeedLines(kit);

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
   * @param speed in pixels per second
   * @param pace the same, compared with the usual speed of the ship
   */
  update(seconds: number, distance: number, length: number, speed: number, pace: number): void {
    const { view, kit, destination } = this;
    const progress = Math.min(1, distance / length);
    const { planet, star, nearness } = approachAt(distance, length);
    view.scroll.x = distance * SKY_SPEED;
    view.dustColors = mixDust(OPEN_SPACE, SKY_NEAR[destination.terrain], 0.3 + 0.55 * progress);
    this.lines.update(seconds, speed, pace);

    this.star.setPosition(star.x, star.y).setScale(star.size);
    this.planet.shader.setPosition(planet.x, planet.y);
    this.planet.setRadius(planet.radius).lightFrom(this.star);
    this.planet.spin = kit.isStill() ? 0 : 0.05;
    this.disc.setPosition(planet.x, planet.y).setDisplaySize(planet.radius * 2, planet.radius * 2);

    const close = ramp(nearness, 0.12, 1);
    this.haze.setPosition(planet.x, planet.y).setDisplaySize(planet.radius * 4.4, planet.radius * 4.4).setAlpha(0.55 * close);
    const [round, flat] = this.glare;
    const size = this.starRadius * star.size;
    round.setPosition(star.x, star.y).setDisplaySize(size * (5 + 7 * close), size * (5 + 7 * close)).setAlpha(0.5 * close);
    flat.setPosition(star.x, star.y).setDisplaySize(size * 24 * close + 1, size * 0.5).setAlpha(0.6 * close);

    // Out here there are fewer and fewer rocks, and then the view is free.
    const isFree = ramp(nearness, 0.09, 0.3);
    for (const { image, speed: slow, x, y } of this.farRocks) {
      const lap = VIEW.width + FAR_ROCKS.room * 2;
      const along = (((x - distance * slow) % lap) + lap) % lap;
      image.setPosition(along - FAR_ROCKS.room, y).setAlpha((0.4 + slow) * (1 - isFree));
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
