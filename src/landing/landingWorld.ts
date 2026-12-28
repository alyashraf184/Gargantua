import type Phaser from 'phaser';
import { createShip, type Ship } from '../art/ship';
import { LANDING } from '../config/tuning';
import type { Planet } from '../data/types';
import { sharpnessOf } from '../view';
import { Airflow } from './airflow';
import { createBackdrop, type Backdrop } from './backdrop';
import { LandingDeck } from './deck';
import { GroundEffects } from './groundEffects';
import { Lamps } from './lamps';
import { closenessToGround, LandingCamera } from './landingCamera';
import { LegSpring } from './legSpring';
import { LANDING_LOOKS } from './looks';

/** Where the ship is and what it does, for one frame. */
export interface ShipPose {
  x: number;
  height: number;
  tilt: number;
  fallSpeed?: number;
  /** 0 is off, 1 is full power. */
  flame?: number;
}

/** Everything you see: sky, land, ship and dust. It draws, but decides nothing. */
export class LandingWorld {
  private readonly ship: Ship;
  private readonly effects: GroundEffects;
  private readonly backdrop: Backdrop;
  private readonly air: Airflow;
  private readonly deck: LandingDeck | undefined;
  private readonly lamps: Lamps;
  private readonly view: LandingCamera;
  private readonly legs = new LegSpring();

  constructor(
    private readonly scene: Phaser.Scene,
    planet: Planet,
    startHeight: number,
    private readonly isCalm: () => boolean,
  ) {
    const look = LANDING_LOOKS[planet.terrain];
    this.backdrop = createBackdrop(scene, planet.terrain, look, isCalm);
    this.air = new Airflow(scene, look, startHeight);
    if (!look.ground) this.deck = new LandingDeck(scene);
    this.lamps = new Lamps(scene);
    this.effects = new GroundEffects(scene, look.dust);
    this.ship = createShip(scene, { style: 'painted', calm: isCalm })
      .setDepth(1)
      .setPilot(true)
      .setStarlight(look.shipLight, look.lightFrom, 0.8);
    this.view = new LandingCamera(scene.cameras.main);
  }

  /** @param viewSpeed above 1 makes the view follow more tightly. Infinity jumps there. */
  draw({ x, height, tilt, fallSpeed = 0, flame = 0 }: ShipPose, seconds: number, viewSpeed = 1): void {
    const calm = this.isCalm();
    // Small steps keep the springy legs steady after a slow frame.
    for (let i = 0; i < 4; i++) this.legs.update(height <= 0, Math.min(seconds, 0.1) / 4);
    this.ship
      .setPosition(x, -height)
      .setAngle(tilt)
      .setLegs(this.legs.compression)
      .setGround(height)
      .setFlame(flame);

    this.view.follow({ x, height, fallSpeed }, calm, Math.max(seconds, 0.001) * viewSpeed);
    const { climb, side } = this.view;
    this.backdrop.update({ climb, side, closeness: closenessToGround(height), calm });
    this.air.update({ climb, side, fallSpeed, calm }, seconds);
    this.deck?.update(seconds, calm);
    this.lamps.update(seconds, calm);
    this.effects.update({ x, height, flame }, seconds);
  }

  /** The feet touch the ground. Safe or not, the legs and the dust react to the speed. */
  touchGround(x: number, fallSpeed: number, isHard: boolean): void {
    const strength = Math.min(1, fallSpeed / (LANDING.safeFallSpeed * 4));
    this.legs.hit(fallSpeed);
    this.effects.puff(x, strength);
    if (!isHard || this.isCalm()) return;
    // Phaser shakes further when the picture has more dots. We want it to feel the same.
    this.scene.cameras.main.shake(200, (0.002 + strength * 0.005) / sharpnessOf(this.scene));
  }

  /** After a bump the cabin light goes out and comes back, like a slow blink. */
  blink(): void {
    const light = { level: 1 };
    this.scene.tweens.add({
      targets: light,
      level: 0.12,
      duration: 110,
      yoyo: true,
      hold: 90,
      repeat: this.isCalm() ? 0 : 1,
      onUpdate: () => this.ship.setWindowGlow(light.level),
    });
  }

  /** Where the feet of the ship are on the screen. */
  get shipOnScreen(): { x: number; y: number; zoom: number } {
    return this.view.onScreen(this.ship);
  }

  destroy(): void {
    this.backdrop.destroy();
  }
}
