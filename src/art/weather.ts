import Phaser from 'phaser';
import { VIEW } from '../config/tuning';
import { css, rgb } from './color';
import { createGlow } from './glow';
import { DEPTH, type ArtKit, type Living, type Moment } from './kit';
import { Random } from './random';

/** Long veils of dust or snow that a gust of wind chases over the ground. */
export class Veils implements Living {
  private readonly veils: { image: Phaser.GameObjects.Image; x: number; high: number; pace: number }[];
  private blown = 0;
  /** Where they fly, following the ground slowly. Cliffs must not make them jump. */
  private groundY: number;

  constructor(
    private readonly kit: ArtKit,
    color: string,
    private readonly opacity: number,
  ) {
    const { scene, stage, pictures, planet, terrain } = kit;
    const random = new Random(`${planet.id} veils`);
    this.groundY = terrain.groundY(planet.layout.shipX);
    const picture = pictures.paintSoft(256, 32, (context) => {
      context.setTransform(1, 0, 0, 0.125, 0, 0);
      const veil = context.createRadialGradient(128, 128, 0, 128, 128, 128);
      for (const [at, solid] of [[0, 1], [0.35, 0.55], [0.7, 0.14], [1, 0]] as const) {
        veil.addColorStop(at, css(rgb(color), solid));
      }
      context.fillStyle = veil;
      context.fillRect(0, 0, 256, 256);
    });
    this.veils = Array.from({ length: 9 }, (_, i) => ({
      image: stage.addPainted(scene.add.image(0, 0, picture), DEPTH.air - 1),
      x: random.between(0, 2400),
      high: 10 + i * 13 + random.between(-6, 6),
      pace: random.between(0.75, 1.3),
    }));
    for (const { image } of this.veils) {
      image.setDisplaySize(random.between(420, 900), random.between(26, 60));
    }
  }

  update({ seconds, gust, scrollX, explorer }: Moment): void {
    this.blown += (60 + gust * 520) * gust * seconds;
    const goal = this.kit.terrain.groundY(explorer.x);
    this.groundY += (goal - this.groundY) * (1 - Math.exp(-2.5 * seconds));
    for (const { image, x, high, pace } of this.veils) {
      image.setVisible(gust > 0.02);
      // Wide enough that nobody sees one of them jump back to the start, even from afar.
      const range = VIEW.width + 1700;
      const at = x + this.blown * pace - scrollX;
      image.setPosition(scrollX + (((at % range) + range) % range) - 850, this.groundY + 26 - high);
      image.setAlpha(gust * this.opacity);
    }
  }
}

/** Now and then, a tiny stone from space burns up high in the sky. */
export class ShootingStars implements Living {
  private readonly streak: Phaser.GameObjects.Image;
  private wait = 6;
  private age = Infinity;
  private from = { x: 0, y: 0, angle: 0 };

  constructor(private readonly kit: ArtKit) {
    const picture = kit.pictures.paint(256, 4, (context) => {
      const tail = context.createLinearGradient(0, 0, 256, 0);
      tail.addColorStop(0, 'rgba(190, 215, 255, 0)');
      tail.addColorStop(0.8, 'rgba(215, 230, 255, 0.5)');
      tail.addColorStop(1, 'rgba(255, 255, 255, 1)');
      context.fillStyle = tail;
      context.beginPath();
      context.moveTo(0, 2);
      context.lineTo(250, 0.4);
      context.arc(253, 2, 1.7, -Math.PI / 2, Math.PI / 2);
      context.lineTo(0, 2);
      context.fill();
    });
    this.streak = kit.stage.addPainted(
      kit.scene.add.image(0, 0, picture).setOrigin(1, 0.5).setScrollFactor(0).setVisible(false),
      DEPTH.skyObjects - 1,
    );
    this.streak.setBlendMode(Phaser.BlendModes.ADD);
  }

  update({ seconds }: Moment): void {
    if (this.kit.isStill()) {
      this.streak.setVisible(false);
      return;
    }
    this.wait -= seconds;
    this.age += seconds;
    if (this.wait <= 0) {
      this.wait = 7 + Math.random() * 16;
      this.age = 0;
      const angle = Math.PI * (Math.random() < 0.5 ? 0.12 + Math.random() * 0.1 : 0.8 + Math.random() * 0.1);
      this.from = { x: 260 + Math.random() * 760, y: 30 + Math.random() * 150, angle };
    }
    const t = this.age / 0.85;
    this.streak.setVisible(t < 1);
    if (t >= 1) return;
    const { x, y, angle } = this.from;
    const way = 430 * t;
    this.streak
      .setPosition(x + Math.cos(angle) * way, y + Math.sin(angle) * way)
      .setRotation(angle)
      .setScale(0.35 + 0.65 * Math.sin(t * Math.PI), 1)
      .setAlpha(Math.sin(t * Math.PI) * 0.9);
  }
}

interface Drop {
  image: Phaser.GameObjects.Image;
  x: number;
  y: number;
  speedX: number;
  speedY: number;
  bottom: number;
}

/** Drops of lava that jump out of the cracks and fall back quickly. */
export class LavaDrops implements Living {
  private readonly drops: Drop[];
  private wait = 1;
  private next = 0;

  /** @param gravity in pixels per second, every second. The same as for you. */
  constructor(
    private readonly kit: ArtKit,
    private readonly gravity: number,
  ) {
    this.drops = Array.from({ length: 14 }, () => ({
      image: kit.stage.addPainted(createGlow(kit.scene, 0xffa53a).setVisible(false), DEPTH.targets),
      x: 0,
      y: 0,
      speedX: 0,
      speedY: 0,
      bottom: 0,
    }));
  }

  update({ seconds, scrollX }: Moment): void {
    if (!this.kit.isStill()) this.wait -= seconds;
    if (this.wait <= 0) {
      this.wait = 0.5 + Math.random() * 1.6;
      const inView = this.kit.planet.layout.pools.filter(
        ({ from, to }) => to > scrollX && from < scrollX + VIEW.width,
      );
      const pool = inView[Math.floor(Math.random() * inView.length)];
      if (pool) this.spurt(pool.from + 10, pool.to - 10, pool.y);
    }
    for (const drop of this.drops) {
      if (!drop.image.visible) continue;
      drop.speedY += this.gravity * seconds;
      drop.x += drop.speedX * seconds;
      drop.y += drop.speedY * seconds;
      drop.image.setPosition(drop.x, drop.y);
      if (drop.y > drop.bottom) drop.image.setVisible(false);
    }
  }

  private spurt(from: number, to: number, y: number): void {
    const x = from + Math.random() * (to - from);
    const count = 2 + Math.floor(Math.random() * 4);
    for (let i = 0; i < count; i++) {
      const drop = this.drops[this.next];
      this.next = (this.next + 1) % this.drops.length;
      const size = 9 + Math.random() * 13;
      drop.image.setDisplaySize(size, size).setVisible(true).setPosition(x, y);
      Object.assign(drop, {
        x,
        y,
        speedX: (Math.random() - 0.5) * 130,
        speedY: -Math.sqrt(2 * this.gravity * (24 + Math.random() * 62)),
        bottom: y + 6,
      });
    }
  }
}
