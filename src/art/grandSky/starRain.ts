import type Phaser from 'phaser';
import { VIEW } from '../../config/tuning';
import { createGlow } from '../glow';
import { DEPTH, type ArtKit } from '../kit';

/**
 * All shooting stars of a real shower fly in the same direction. But the eye sees
 * them spread out from one point, like the two sides of a long, straight road.
 */
const SOURCE = { x: 985, y: -190 };
const STREAK = { width: 420, height: 7 };
const MOST = 100;
/** So many light up every second in the best moment of the night. */
const PER_SECOND = 34;
/** Most of them are quick and thin. One in so many is a slow, bright one that leaves a trail. */
const BIG_ONE_IN = 9;
const COLORS = [0xffffff, 0xd8e6ff, 0xc8fff4, 0xffe6cc] as const;

interface Streak {
  image: Phaser.GameObjects.Image;
  head: Phaser.GameObjects.Image;
  angle: number;
  /** How far from the source it lights up, and how far it flies. */
  from: number;
  way: number;
  size: number;
  isBig: boolean;
  age: number;
  lasts: number;
}

/** Lines of light all over the sky. */
export class StarRain {
  private readonly streaks: readonly Streak[];
  private next = 0;
  private wait = 0;
  private count = 0;

  constructor(private readonly kit: ArtKit) {
    const { scene, stage, pictures } = kit;
    const picture = pictures.paint(STREAK.width, STREAK.height, paintStreak);
    this.streaks = Array.from({ length: MOST }, () => ({
      image: stage.addPainted(
        scene.add.image(0, 0, picture).setOrigin(1, 0.5).setScrollFactor(0).setVisible(false).setBlendMode('ADD'),
        DEPTH.skyObjects - 2,
      ),
      head: stage.addPainted(createGlow(scene, 0xffffff).setScrollFactor(0).setVisible(false), DEPTH.skyObjects - 2),
      angle: 0,
      from: 0,
      way: 0,
      size: 1,
      isBig: false,
      age: Infinity,
      lasts: 1,
    }));
  }

  /** @param strength 0 is an empty sky, and 1 is the best minute of the night */
  update(seconds: number, strength: number): void {
    if (strength > 0 && !this.kit.isStill()) {
      this.wait -= seconds * strength;
      // Sometimes many at once and then none for a moment, as real ones do.
      for (; this.wait <= 0; this.wait += (-Math.log(1 - Math.random())) / PER_SECOND) this.light();
    }
    for (const streak of this.streaks) this.fly(streak, seconds);
  }

  private light(): void {
    const streak = this.streaks[this.next];
    this.next = (this.next + 1) % MOST;
    if (!streak || streak.age < streak.lasts) return;
    this.count++;
    const isBig = this.count % BIG_ONE_IN === 0;
    // Down to the left, and straight to a random spot in the sky.
    const goal = { x: Math.random() * (VIEW.width + 240) - 120, y: Math.random() * 400 + 10 };
    const away = Math.hypot(goal.x - SOURCE.x, goal.y - SOURCE.y);
    Object.assign(streak, {
      angle: Math.atan2(goal.y - SOURCE.y, goal.x - SOURCE.x),
      from: away * 0.82,
      // Close to the source they come right at us, so their lines are short.
      way: away * (isBig ? 0.62 : 0.36 + Math.random() * 0.3),
      size: isBig ? 1.2 : 0.34 + Math.random() ** 2 * 0.7,
      isBig,
      age: 0,
      lasts: isBig ? 1.9 : 0.5 + Math.random() * 0.6,
    });
    const color = COLORS[Math.floor(Math.random() * COLORS.length)];
    streak.image.setTint(isBig ? 0xc8fff4 : color);
    streak.head.setTint(isBig ? 0x9ff5e6 : color);
  }

  private fly(streak: Streak, seconds: number): void {
    const { image, head, angle, from, way, size, isBig } = streak;
    if (streak.age === Infinity) return;
    streak.age += seconds;
    const t = streak.age / streak.lasts;
    const isThere = t < 1;
    image.setVisible(isThere);
    head.setVisible(isThere);
    if (!isThere) {
      streak.age = Infinity;
      return;
    }
    const distance = from + way * (1 - (1 - t) ** 1.5);
    const x = SOURCE.x + Math.cos(angle) * distance;
    const y = SOURCE.y + Math.sin(angle) * distance;
    const light = Math.sin(Math.min(1, t * 1.15) * Math.PI) ** 0.8;
    // The line can never be longer than the way that lies behind it.
    const length = Math.min(STREAK.width * size, distance - from + 12);
    image.setPosition(x, y).setRotation(angle).setDisplaySize(length, STREAK.height * (isBig ? 1.9 : 0.9 + size * 0.5)).setAlpha(light * (isBig ? 1 : 0.6 + size * 0.4));
    const glow = isBig ? 84 : 14 + size * 24;
    head.setPosition(x, y).setDisplaySize(glow, glow).setAlpha(light * (isBig ? 0.85 : 0.6));
  }
}

function paintStreak(context: CanvasRenderingContext2D): void {
  const { width, height } = STREAK;
  const tail = context.createLinearGradient(0, 0, width, 0);
  for (const [at, solid] of [[0, 0], [0.45, 0.1], [0.8, 0.42], [0.96, 0.95], [1, 1]] as const) tail.addColorStop(at, `rgba(255, 255, 255, ${solid})`);
  context.fillStyle = tail;
  context.beginPath();
  context.moveTo(0, height / 2);
  context.lineTo(width - 3, height / 2 - 1.5);
  context.arc(width - 3, height / 2, 1.5, -Math.PI / 2, Math.PI / 2);
  context.closePath();
  context.fill();
}
