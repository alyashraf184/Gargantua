import Phaser from 'phaser';
import { VIEW } from '../../config/tuning';
import type { Stretch } from '../../data/types';
import { css, rgb } from '../color';
import { HONEST } from '../honest';
import { DEPTH, type ArtKit, type Living, type Moment } from '../kit';
import { Random } from '../random';
import { paintSky, SKY_SCALE } from '../sky';

/** The colors of the water, and what light does in it. */
export interface DepthsLook {
  seed: string;
  /** From the surface down to the deepest spot. */
  colors: readonly string[];
  /** A thin layer in front of everything that is under water, near the surface and deep down. */
  veil: readonly [top: string, bottom: string];
  /** Starlight that falls through the holes. */
  beams: { color: number; strength: number };
  /** How dark it gets: nothing until `from`, and all of it at `to`, in pixels below the surface. */
  night: { color: string; from: number; to: number; strength: number };
}

/** The backdrop is very far away, so it hardly moves when you swim past it. */
const FAR = 0.06;
const BEAM = { height: 760, lean: 190, scale: 4 };
const VEIL_SCALE = 4;
/** Around the explorer, a lamp in the helmet keeps the dark away. In pixels. */
const LAMP = { bright: 200, dim: 350, dark: 620, picture: 200 };
/** The dark has to cover the whole screen, wherever the explorer is on it. */
const NIGHT_REACH = 1500;

/** Everything that makes water look deep: its colors, beams of light, and the dark. */
export class Depths implements Living {
  /** Some of the dark goes away if something down there gives light. From 0 to 1. */
  brightness = 0;
  /** It gets brighter slowly, because eyes need a moment. */
  private seenBrightness = 0;
  private readonly beams: readonly { image: Phaser.GameObjects.Image; phase: number }[];
  private readonly night: Phaser.GameObjects.Image;
  private readonly sea: number;

  constructor(
    private readonly kit: ArtKit,
    private readonly look: DepthsLook,
    water: Stretch,
    holes: readonly Stretch[],
  ) {
    this.sea = kit.terrain.sea ?? 0;
    this.addBackdrop();
    this.addVeil(water);
    this.beams = holes.flatMap((hole, i) => this.addBeams(hole, i));
    this.night = this.addNight();
  }

  update({ seconds, time, explorer }: Moment): void {
    const { from, to, strength } = this.look.night;
    const t = Math.min(1, Math.max(0, (explorer.y - this.sea - from) / (to - from)));
    this.seenBrightness += (this.brightness - this.seenBrightness) * (1 - Math.exp(-0.8 * seconds));
    this.night
      .setVisible(t > 0)
      .setAlpha(strength * t * (2 - t) * (1 - 0.6 * this.seenBrightness))
      .setPosition(explorer.x, explorer.y - 34);
    const isStill = this.kit.isStill();
    for (const { image, phase } of this.beams) {
      const shimmer = isStill ? 0.7 : 0.7 + 0.3 * Math.sin(time * 0.55 + phase);
      image.setAlpha(this.look.beams.strength * shimmer);
    }
  }

  /** Bands of color like those in the sky, only that they get darker from top to bottom. */
  private addBackdrop(): void {
    const { scene, stage, pictures, terrain } = this.kit;
    const { seed, colors } = this.look;
    const width = VIEW.width + (terrain.width - VIEW.width) * FAR;
    const height = terrain.height - this.sea;
    // The rings begin so far above the water that they look nearly flat.
    const away = 2600;
    const picture = pictures.paintSoft(width / SKY_SCALE, height / SKY_SCALE, (context) =>
      paintSky(context, {
        seed,
        colors,
        center: { x: width * 0.42, y: -away },
        begins: away,
        reach: height,
        flatten: 1,
        rings: { width: 46, strength: 0.05 },
        wobble: 120,
      }),
    );
    const add = (): Phaser.GameObjects.Image =>
      scene.add.image(0, this.sea, picture).setOrigin(0).setScale(SKY_SCALE).setScrollFactor(FAR, 1);
    // There may really be an ocean on this planet. So in Reality View, it is still there.
    stage.addPainted(add(), DEPTH.water);
    stage.addHonest(add().setAlpha(0.3), DEPTH.water);
    const line = pictures.paint(256, 4, (context) => {
      context.strokeStyle = HONEST.dashes;
      context.lineWidth = 2;
      context.setLineDash([7, 6]);
      context.moveTo(0, 2);
      context.lineTo(256, 2);
      context.stroke();
    });
    // The land lies in front of it, so it only shows where there is water.
    for (let x = 0; x < terrain.width; x += 256) {
      stage.addHonest(scene.add.image(x, this.sea, line).setOrigin(0, 0.5), DEPTH.water + 0.5);
    }
  }

  /** It has exactly the shape of the water, so that it does not lie on the land. */
  private addVeil({ from, to }: Stretch): void {
    const { scene, stage, pictures, terrain } = this.kit;
    const [top, bottom] = this.look.veil;
    const height = terrain.height - this.sea;
    const picture = pictures.paintSoft((to - from) / VEIL_SCALE, height / VEIL_SCALE, (context) => {
      context.scale(1 / VEIL_SCALE, 1 / VEIL_SCALE);
      context.translate(-from, -this.sea);
      const shade = context.createLinearGradient(0, this.sea, 0, terrain.height);
      shade.addColorStop(0, css(rgb(top), 0.2));
      shade.addColorStop(1, css(rgb(bottom), 0.3));
      context.fillStyle = shade;
      context.beginPath();
      context.moveTo(from, this.sea);
      for (let x = from; x <= to; x += VEIL_SCALE) context.lineTo(x, terrain.groundY(Math.min(x, to - 1)) + 2);
      context.lineTo(to, this.sea);
      context.fill();
      for (const { x, y, width, height: tall } of terrain.blocks) context.clearRect(x, y, width, tall);
    });
    stage.addPainted(scene.add.image(from, this.sea, picture).setOrigin(0).setScale(VEIL_SCALE), DEPTH.explorer + 4);
  }

  private addBeams({ from, to }: Stretch, order: number): { image: Phaser.GameObjects.Image; phase: number }[] {
    const { scene, stage, pictures } = this.kit;
    const { height, lean, scale } = BEAM;
    const width = to - from + lean + 120;
    return [0, 1].map((set) => {
      const random = new Random(`${this.look.seed} beams ${order} ${set}`);
      const picture = pictures.paintSoft(width / scale, height / scale, (context) => {
        context.scale(1 / scale, 1 / scale);
        context.filter = 'blur(2px)';
        for (let i = 0; i < 4; i++) {
          const beam = random.between(26, 86);
          const x = 30 + random.between(0, Math.max(1, to - from - beam));
          const light = context.createLinearGradient(0, 0, 0, height * random.between(0.6, 1));
          light.addColorStop(0, `rgba(255, 255, 255, ${random.between(0.3, 0.6)})`);
          light.addColorStop(0.5, 'rgba(255, 255, 255, 0.16)');
          light.addColorStop(1, 'rgba(255, 255, 255, 0)');
          context.fillStyle = light;
          context.beginPath();
          context.moveTo(x, 0);
          context.lineTo(x + beam, 0);
          context.lineTo(x + beam * 1.9 + lean, height);
          context.lineTo(x + lean - beam * 0.4, height);
          context.fill();
        }
      });
      const image = scene.add
        .image(from - 30, this.sea, picture)
        .setOrigin(0)
        .setScale(scale)
        .setTint(this.look.beams.color)
        .setBlendMode(Phaser.BlendModes.ADD);
      return { image: stage.addPainted(image, DEPTH.water + 6), phase: set * Math.PI + order };
    });
  }

  private addNight(): Phaser.GameObjects.Image {
    const { scene, stage, pictures } = this.kit;
    const { picture: size, bright, dim, dark } = LAMP;
    const color = rgb(this.look.night.color);
    const picture = pictures.paintSoft(size, size, (context) => {
      const shade = context.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
      const at = (pixels: number): number => pixels / NIGHT_REACH;
      shade.addColorStop(at(bright), css(color, 0));
      shade.addColorStop(at(dim), css(color, 0.45));
      shade.addColorStop(at(dark), css(color, 1));
      context.fillStyle = shade;
      context.fillRect(0, 0, size, size);
    });
    const image = scene.add.image(0, 0, picture).setDisplaySize(NIGHT_REACH * 2, NIGHT_REACH * 2);
    return stage.addPainted(image, DEPTH.dark);
  }
}
