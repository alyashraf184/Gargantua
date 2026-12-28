import type Phaser from 'phaser';
import { VIEW } from '../config/tuning';
import { css, rgb } from './color';
import type { Point } from './field';
import { DEPTH, type ArtKit, type Living, type Moment } from './kit';
import { Random } from './random';

/**
 * Dark, blurry rocks right in front of the camera. They slide past faster than
 * the ground, and that is what makes the world feel deep.
 */
export interface ForegroundLook {
  color: string;
  /** Pointed shards instead of rounded rocks. */
  isSharp: boolean;
}

/** How much faster than the ground they move. */
const CLOSENESS = 1.45;
/** Never higher than this on the screen, so they cannot hide anything. */
const TALLEST = 74;
/** Painted this much smaller and then stretched, which blurs them. */
const BLUR = 7;
const PICTURES = 4;

export class Foreground implements Living {
  private readonly rocks: { image: Phaser.GameObjects.Image; x: number; width: number }[] = [];
  private readonly usualScroll: number;
  /** In deep water, there is nothing right in front of the camera. */
  private readonly canDive: boolean;

  constructor({ scene, stage, pictures, planet, terrain }: ArtKit, look: ForegroundLook) {
    const random = new Random(`${planet.id} foreground`);
    const names = Array.from({ length: PICTURES }, () => {
      const outline = rockOutline(random, look.isSharp);
      return pictures.paintSoft(64, 24, (context) => {
        // Darker toward the ground, and out of focus.
        const shade = context.createLinearGradient(0, 4, 0, 24);
        shade.addColorStop(0, css(rgb(look.color), 0.55));
        shade.addColorStop(0.7, css(rgb(look.color), 0.95));
        context.fillStyle = shade;
        context.filter = 'blur(1.1px)';
        context.beginPath();
        for (const { x, y } of outline) context.lineTo(4 + x * 56, 24 - y * 19);
        context.fill();
      });
    });
    this.usualScroll = terrain.groundY(planet.layout.shipX) - 470;
    this.canDive = terrain.sea !== undefined;
    const end = (planet.layout.width - VIEW.width) * CLOSENESS + VIEW.width;
    for (let x = random.between(-100, 300); x < end; x += random.between(520, 1500)) {
      const scale = BLUR * random.between(0.65, 1.15);
      const image = scene.add
        .image(0, 0, names[Math.floor(random.next() * PICTURES)])
        .setOrigin(0, 1)
        .setScrollFactor(0)
        .setScale(scale, Math.min(scale, TALLEST / 19) * random.between(0.6, 1))
        .setFlipX(random.chance(0.5));
      stage.addPainted(image, DEPTH.air + 1);
      this.rocks.push({ image, x, width: 64 * scale });
    }
  }

  update({ scrollX, scrollY }: Moment): void {
    // Climb up and they sink out of the picture. They never come any higher.
    const above = this.usualScroll - scrollY;
    const sink = Math.max(this.canDive ? -above : 0, above) * CLOSENESS;
    for (const { image, x, width } of this.rocks) {
      const left = x - scrollX * CLOSENESS;
      image.setVisible(left < VIEW.width && left > -width && sink < TALLEST);
      image.setPosition(left, VIEW.height + 8 + sink);
    }
  }
}

/** Both numbers run from 0 to 1. */
function rockOutline(random: Random, isSharp: boolean): Point[] {
  const points: Point[] = [{ x: 0, y: -0.2 }];
  const corners = isSharp ? 7 : 12;
  for (let i = 1; i < corners; i++) {
    const x = i / corners;
    const hill = Math.sin(x * Math.PI) ** 0.7;
    const y = isSharp && i % 2 === 0 ? random.between(0.4, 0.62) : random.between(0.6, 1);
    points.push({ x: x + random.between(-0.03, 0.03), y: y * hill });
  }
  points.push({ x: 1, y: -0.2 });
  return points;
}
