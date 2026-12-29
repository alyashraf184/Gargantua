import Phaser from 'phaser';
import { Agate, type AgateLook } from '../art/agate';
import { drawAstronaut, type AstronautColors, type Pose } from '../art/astronaut';
import { css, rgb } from '../art/color';
import { fieldBelow, type Outline, type Point } from '../art/field';
import { Pictures } from '../art/pictures';
import { createShip } from '../art/ship';
import { Star } from '../art/star';
import { STAR_LOOKS } from '../art/starLooks';
import { VIEW } from '../config/tuning';
import { addDeepField, DeepFieldView } from '../space/deepField';

/**
 * The picture behind the title: someone small on a quiet hill, watching a red
 * star come up. The middle of the picture stays dark, so the menu is easy to read.
 */

const STAR = { x: 1010, y: 596, radius: 76 };
const EXPLORER_X = 262;
const SHIP = { x: 118, scale: 0.86 };
/** Which part of the endless sky is above the hill, and how fast it drifts. */
const SKY = { x: 2600, y: 2400, drift: 2.4 };

const LIGHT: AgateLook['light'] = { color: '#ff9a5c', x: 0.93, y: -0.36, strength: 0.95 };

const HILL: AgateLook = {
  seed: 'title hill',
  layers: ['#43203a', '#7c3f48', '#2c1530', '#a85a4a', '#552a42', '#33183a', '#8d4a4a'],
  thickness: [3, 22],
  seam: '#ffc38f',
  seamGlow: 0.2,
  crust: '#a9604f',
  crustDepth: 5,
  rim: 8,
  crumble: 0,
  deep: '#0b0713',
  deepAt: 170,
  waves: { height: 34, width: 300 },
  eyes: { every: 420, radius: 60, rings: 130 },
  light: LIGHT,
};

const FAR_RIDGE: AgateLook = {
  ...HILL,
  seed: 'title ridge',
  layers: ['#6b2f40', '#8a414a', '#54263c'],
  thickness: [4, 14],
  crustDepth: 3,
  rim: 5,
  deep: '#2a1228',
  deepAt: 110,
  waves: { height: 12, width: 240 },
  eyes: undefined,
};

/** A soft hill: high near the explorer, low where the star comes up. */
function hillY(x: number): number {
  const hill = Math.exp(-(((x - 240) / 330) ** 2));
  return 700 - 108 * hill - 10 * Math.sin(x / 170) - 4 * Math.sin(x / 47 + 1);
}

function ridgeY(x: number): number {
  return 640 - 16 * Math.sin(x / 210 + 0.6) - 7 * Math.sin(x / 73) - 22 * Math.exp(-(((x - 640) / 260) ** 2));
}

/** The explorer is painted at twice its size, to keep it sharp. */
const FIGURE = { scale: 2, width: 110, height: 90, feetX: 60, feetY: 82 };

export class TitlePicture {
  private readonly pictures: Pictures;
  private readonly sky = new DeepFieldView();
  private readonly figure: Phaser.Textures.CanvasTexture;
  private elapsed = 0;

  constructor(
    private readonly scene: Phaser.Scene,
    private readonly isStill: () => boolean,
    private readonly suit: () => AstronautColors,
  ) {
    this.pictures = new Pictures(scene);
    Object.assign(this.sky.scroll, { x: SKY.x, y: SKY.y });
    addDeepField(scene, this.sky);
    this.addSunrise();
    this.addLand(FAR_RIDGE, ridgeY);
    this.addLand(HILL, hillY);
    this.addShip();
    this.figure = this.addExplorer();
    this.update(0);
  }

  /** Call every frame. */
  update(seconds: number): void {
    const isStill = this.isStill();
    this.sky.twinkle = isStill ? 0 : 1;
    if (!isStill) {
      this.elapsed += seconds;
      this.sky.scroll.x += SKY.drift * seconds;
    }
    this.drawExplorer(this.elapsed);
  }

  private addSunrise(): void {
    const size = 256;
    const glow = this.pictures.paint(size, size, (context) => {
      const light = context.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
      light.addColorStop(0, css(rgb('#ff8a50'), 0.55));
      light.addColorStop(0.3, css(rgb('#d9543a'), 0.26));
      light.addColorStop(0.65, css(rgb('#8a2f4a'), 0.09));
      light.addColorStop(1, css(rgb('#8a2f4a'), 0));
      context.fillStyle = light;
      context.fillRect(0, 0, size, size);
    });
    this.scene.add
      .image(STAR.x, STAR.y + 20, glow)
      .setDisplaySize(1500, 760)
      .setBlendMode(Phaser.BlendModes.ADD);
    const look = { ...STAR_LOOKS.twilight, radius: STAR.radius };
    const star = new Star(this.scene, look, this.isStill);
    star.shape.setPosition(STAR.x, STAR.y);
  }

  private addLand(look: AgateLook, groundY: (x: number) => number): void {
    const area = { x: 0, y: 560, width: VIEW.width, height: VIEW.height - 560 };
    const outline: Outline = { groundY, cliffs: [] };
    const paint = new Agate(look).cut(fieldBelow(outline, area));
    const picture = this.pictures.paint(area.width, area.height, (context) => paint(context, area));
    this.scene.add.image(area.x, area.y, picture).setOrigin(0);
  }

  private addShip(): void {
    // The hill is a little steep here, so the ship leans with it.
    const slope = (hillY(SHIP.x + 30) - hillY(SHIP.x - 30)) / 60;
    createShip(this.scene, { style: 'painted', calm: this.isStill })
      .setPosition(SHIP.x, hillY(SHIP.x) + 3)
      .setRotation(Math.atan(slope))
      .setScale(SHIP.scale)
      .setStarlight(0xff9a5c, 'right');
  }

  private addExplorer(): Phaser.Textures.CanvasTexture {
    const { scale, width, height, feetX, feetY } = FIGURE;
    const canvas = this.pictures.canvas(width * scale, height * scale);
    this.scene.add
      .image(EXPLORER_X, hillY(EXPLORER_X) + 1, canvas.key)
      .setOrigin(feetX / width, feetY / height)
      .setScale(1.15 / scale);
    return canvas;
  }

  private drawExplorer(time: number): void {
    const { scale, feetX, feetY } = FIGURE;
    const { context } = this.figure;
    const pose: Pose = {
      step: 0,
      pace: 0,
      air: 0,
      fall: 0,
      squash: 0,
      weight: 0.1,
      scan: 0,
      rest: 0,
      swim: 0,
      tilt: 0,
      wings: 0,
      time,
      scarf: scarfInWind(time),
    };
    this.figure.clear();
    context.save();
    context.scale(scale, scale);
    context.translate(feetX, feetY);
    drawAstronaut(context, pose, this.suit());
    context.restore();
    this.figure.refresh();
  }
}

/** The scarf points away from the star and waves slowly. */
function scarfInWind(time: number): Point[] {
  return Array.from({ length: 8 }, (_, i) => ({
    x: -4 - i * 4,
    y: -33 + i * 0.7 + Math.sin(time * 1.9 - i * 0.75) * i * 0.55,
  }));
}
