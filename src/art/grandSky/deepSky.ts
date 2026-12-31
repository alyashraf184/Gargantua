import type Phaser from 'phaser';
import { VIEW } from '../../config/tuning';
import { css, rgb } from '../color';
import { DEPTH, type ArtKit, type Living, type Moment } from '../kit';
import { Random } from '../random';
import { paintStars } from '../sky';
import { keepBright } from '../selfLit';

/** The stars slide this far while you walk through the whole world. */
const DRIFT = 40;
const FIELD = { width: VIEW.width + DRIFT, height: 600 };
/** The river of stars runs down from the right to the left. */
const riverAt = (x: number): number => 60 + (1 - x / FIELD.width) * 330 + Math.sin(x / 190) * 26;

/** All the stars that are always there, and that only the dark can show. */
export class DeepSky implements Living {
  private readonly clouds: Phaser.GameObjects.Image;
  private readonly layers: readonly Phaser.GameObjects.Image[];

  constructor(private readonly kit: ArtKit) {
    const { scene, stage, pictures } = kit;
    const add = (picture: string): Phaser.GameObjects.Image =>
      stage.addPainted(
        keepBright(scene.add.image(0, 0, picture).setOrigin(0).setScrollFactor(0).setVisible(false)),
        DEPTH.sky + 2,
      );
    this.clouds = add(pictures.paintSoft(FIELD.width, FIELD.height, paintClouds)).setBlendMode('ADD');
    // Two halves that do not twinkle at the same time.
    this.layers = [0, 1].map((half) => add(pictures.paint(FIELD.width, FIELD.height, (context) => paintHalf(context, half))));
  }

  update({ along, dusk, time }: Moment): void {
    const now = this.kit.isStill() ? 0 : time;
    const x = -along * DRIFT;
    // The brightest stars come out first, and the clouds between them last.
    const isDark = dusk > 0.12;
    this.clouds.setVisible(isDark).setX(x).setAlpha(Math.max(0, dusk - 0.35) * 1.5);
    this.layers.forEach((layer, i) => {
      const twinkle = 0.86 + 0.14 * Math.sin(now * 1.7 + i * Math.PI);
      layer.setVisible(isDark).setX(x).setAlpha(Math.min(1, Math.max(0, (dusk - 0.12) * 1.35)) * twinkle);
    });
  }
}

function paintHalf(context: CanvasRenderingContext2D, half: number): void {
  const random = new Random(`deep sky ${half}`);
  const { width, height } = FIELD;
  paintStars(context, FIELD, random, 260, (_, y) => 1 - y * 0.55);
  // Far more of them, and much smaller ones, in the river.
  for (let i = 0; i < 900; i++) {
    const x = random.next() * width;
    const away = (random.next() + random.next() + random.next() - 1.5) * 130;
    const y = riverAt(x) + away;
    if (y < 0 || y > height) continue;
    context.fillStyle = css(rgb(random.pick(['#ffffff', '#cfdcff', '#ffdcc0'])), random.between(0.12, 0.5) * (1 - Math.abs(away) / 200));
    context.fillRect(x, y, 1, 1);
  }
  // A few that everybody would give a name to.
  for (let i = 0; i < 7; i++) {
    const [x, y, size] = [random.between(40, width - 40), random.between(20, 330), random.between(7, 13)];
    const shine = context.createRadialGradient(x, y, 0, x, y, size);
    for (const [at, solid] of [[0, 0.95], [0.12, 0.5], [0.4, 0.12], [1, 0]] as const) shine.addColorStop(at, css(rgb('#e6eeff'), solid));
    context.fillStyle = shine;
    context.fillRect(x - size, y - size, size * 2, size * 2);
  }
}

function paintClouds(context: CanvasRenderingContext2D): void {
  const random = new Random('deep sky clouds');
  for (let i = 0; i < 70; i++) {
    const x = random.between(-60, FIELD.width + 60);
    const y = riverAt(x) + random.between(-60, 60);
    const size = random.between(70, 210);
    const cloud = context.createRadialGradient(x, y, 0, x, y, size);
    const color = rgb(random.pick(['#5a4bb8', '#3f6bc4', '#8a4a9c', '#c9708a']));
    cloud.addColorStop(0, css(color, 0.085));
    cloud.addColorStop(0.5, css(color, 0.035));
    cloud.addColorStop(1, css(color, 0));
    context.fillStyle = cloud;
    context.fillRect(x - size, y - size, size * 2, size * 2);
  }
}
