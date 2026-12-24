import Phaser from 'phaser';
import { createGlow } from '../art/glow';
import { DETAIL, paintTexture, type Pen } from '../art/paintTexture';

const PUFF = { width: 48, height: 48, originX: 24, originY: 24 };
/** The engine starts to stir up dust this close to the ground. */
const DUST_HEIGHT = 190;

/** What happens on the ground below the ship: its shadow, its light and the dust. */
export class GroundEffects {
  private readonly shadow: Phaser.GameObjects.Image;
  private readonly light: Phaser.GameObjects.Image;
  private readonly dust: Phaser.GameObjects.Particles.ParticleEmitter;
  /** Collects parts of a particle, so the amount of dust is the same at any frame rate. */
  private owed = 0;

  constructor(scene: Phaser.Scene, dustColor: number) {
    // A shadow is the same soft spot, only dark and painted normally.
    this.shadow = createGlow(scene, 0x0a0410).setBlendMode(Phaser.BlendModes.NORMAL);
    this.light = createGlow(scene, 0xffa566);
    scene.add.existing(this.shadow);
    scene.add.existing(this.light);

    this.dust = scene.add.particles(0, 0, paintTexture(scene, 'landing-puff', PUFF, paintPuff), {
      emitting: false,
      lifespan: { min: 700, max: 1700 },
      speedX: { onEmit: () => (Math.random() < 0.5 ? -1 : 1) * (40 + Math.random() * 190) },
      speedY: { min: -46, max: -4 },
      accelerationY: 16,
      scale: { start: 0.18 / DETAIL, end: 1.5 / DETAIL, ease: 'Quad.easeOut' },
      alpha: { start: 0.42, end: 0 },
      rotate: { min: 0, max: 360 },
      tint: dustColor,
      maxAliveParticles: 90,
    });
    this.dust.setDepth(3);
  }

  update(ship: { x: number; height: number; flame: number }, seconds: number): void {
    const near = Math.max(0, 1 - ship.height / DUST_HEIGHT);
    this.shadow
      .setPosition(ship.x, 3)
      .setDisplaySize(190 + ship.height * 0.5, 26)
      .setAlpha(0.75 * Math.max(0, 1 - ship.height / 320));
    this.light.setPosition(ship.x, 1).setDisplaySize(360, 70).setAlpha(ship.flame * near * 0.9);

    this.owed += ship.flame * near * seconds * 42;
    const count = Math.floor(this.owed);
    this.owed -= count;
    if (count > 0) this.dust.emitParticleAt(ship.x + (Math.random() - 0.5) * 30, -3, count);
  }

  /** A puff to both sides when the feet touch the ground. Strength is 0 to 1. */
  puff(x: number, strength: number): void {
    for (const foot of [-38, 0, 38]) this.dust.emitParticleAt(x + foot, -2, 3 + Math.round(strength * 9));
  }
}

function paintPuff(pen: Pen): void {
  const spots = [[-5, 2, 15], [6, 3, 14], [0, -5, 15]] as const;
  for (const [x, y, radius] of spots) {
    const soft = pen.createRadialGradient(x, y, 0, x, y, radius);
    soft.addColorStop(0, 'rgba(255, 255, 255, 0.55)');
    soft.addColorStop(0.5, 'rgba(255, 255, 255, 0.24)');
    soft.addColorStop(1, 'rgba(255, 255, 255, 0)');
    pen.fillStyle = soft;
    pen.fillRect(-24, -24, 48, 48);
  }
}
