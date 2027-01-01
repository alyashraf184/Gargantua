import type Phaser from 'phaser';
import { DEPTH, type PictureKit } from '../art/kit';
import { createShip, type Ship } from '../art/ship';
import { FLIGHT } from '../config/flightTuning';
import { between, ramp } from '../logic/ease';
import { orbitAt } from '../logic/flight/approach';
import type { FlightRun } from '../logic/flight/flightRun';
import type { Point } from '../logic/lens';
import { drawWake } from '../space/wake';
import type { DustArt } from './dustArt';

/** The ship is painted standing up, about 110 high. Here it is smaller and lies on its side. */
const SCALE = 0.56;
const MIDDLE = 55 * SCALE;
/** How far the nose follows when it goes up or down, in radians. */
const LEAN = 0.3;
/** The light behind the engine stays visible for this long. */
const WAKE_SECONDS = 0.62;
/** A hull with only one plate left smokes this often. */
const SMOKE_SECONDS = 0.085;
/** Without any plate, the ship turns around itself while it slows down. */
const TUMBLE = { turnSpeed: 4.4, friction: 1.6 };
/** After the arrival, the curve behind it stays for longer, like a line that somebody has drawn. */
const ORBIT_SECONDS = 2.6;
/** With less motion, it waits at this moment of its way. */
const STILL_AT = 1.5;

/** The ship from the side, the way it flies: painted, and as a wireframe. */
export class ShipArt {
  private readonly ships: readonly Ship[];
  private readonly pen: Phaser.GameObjects.Graphics;
  /** Where the engine was during the last moments. The newest place comes first. */
  private trail: (Point & { age: number })[] = [];
  private smokeIn = 0;
  /** Seconds since it lost its last plate, or since it arrived. */
  private endedFor = 0;

  constructor(
    private readonly kit: PictureKit,
    private readonly dust: DustArt,
  ) {
    const { scene, stage, isStill } = kit;
    this.pen = stage.addPainted(scene.add.graphics().setBlendMode('ADD'), DEPTH.explorer - 1);
    const painted = createShip(scene, { style: 'painted', calm: isStill }).setStarlight(0xffc9a0, 'left', 0.7);
    const wire = createShip(scene, { style: 'wire', calm: isStill });
    this.ships = [stage.addPainted(painted, DEPTH.explorer), stage.addHonest(wire, DEPTH.explorer)];
    for (const ship of this.ships) ship.setScale(SCALE).setLegs(0).setPilot(true);
  }

  /** Everything as if nothing had happened, for another try. */
  reset(): void {
    this.trail = [];
    this.endedFor = 0;
  }

  /**
   * @param distance how far the ship has come
   * @param scrollX left edge of the view
   * @param lead seconds since the last tick of the rules
   * @returns the middle of the ship, on the screen
   */
  update(run: FlightRun, distance: number, scrollX: number, lead: number, seconds: number, time: number): Point {
    const { ship, vitals, hasArrived } = run;
    const isOver = vitals.isDown || hasArrived;
    this.endedFor = isOver ? this.endedFor + seconds : 0;
    const isStill = this.kit.isStill();

    const left = scrollX - distance;
    let [x, y] = [ship.x + ship.vx * lead - left, ship.y + ship.vy * lead];
    let turn = (ship.vy / FLIGHT.steerSpeed) * LEAN;
    let scale = SCALE;
    let flame = this.flameOf(run);
    if (vitals.isDown) {
      const drift = isStill ? 0 : (1 - Math.exp(-TUMBLE.friction * this.endedFor)) / TUMBLE.friction;
      x = Math.max(40, ship.x - left + ship.vx * drift);
      y = Math.min(690, Math.max(30, ship.y + ship.vy * drift));
      if (!isStill) turn += Math.sign(ship.vy || 1) * TUMBLE.turnSpeed * drift * 2;
      flame = 0;
    } else if (hasArrived) {
      const shot = orbitAt({ x: ship.x - left, y: ship.y }, isStill ? STILL_AT : this.endedFor);
      ({ x, y } = shot);
      // It begins the curve with the nose where it was.
      turn = between(turn, shot.heading, isStill ? 1 : ramp(this.endedFor, 0, 0.9));
      scale = SCALE * shot.size;
      flame = 1 - 0.45 * ramp(this.endedFor, 0.6, 2.4);
    } else if (run.dazedFor > 0 && !isStill) {
      turn += Math.sin(time * 46) * 0.16;
    }

    const blink = isStill ? 0.55 : 0.6 + 0.4 * Math.sign(Math.sin(time * 24));
    const isBlinking = vitals.isSafe && !isOver;
    // The ship turns around its foot, so its foot moves around its middle.
    const middle = (MIDDLE * scale) / SCALE;
    for (const it of this.ships) {
      it.setPosition(scrollX + x - Math.cos(turn) * middle, y - Math.sin(turn) * middle)
        .setRotation(Math.PI / 2 + turn)
        .setScale(scale)
        .setFlame(flame)
        .setAlpha(isBlinking ? blink : 1);
    }

    const engine = { x: scrollX + x - Math.cos(turn) * middle, y: y - Math.sin(turn) * middle };
    this.leaveWake(engine, flame, scale / SCALE, seconds, hasArrived ? ORBIT_SECONDS : WAKE_SECONDS);
    if (vitals.hearts <= 1 && !hasArrived) this.leaveSmoke(engine, seconds);
    return { x, y };
  }

  /** The engine works harder when you push forward, and rests while the ship brakes. */
  private flameOf({ ship, speed, course }: FlightRun): number {
    const pace = speed / course.speed;
    return Math.min(1, Math.max(0.1, 0.56 * pace ** 2 + 0.36 * (ship.vx / FLIGHT.steerSpeed)));
  }

  private leaveWake(engine: Point, strength: number, size: number, seconds: number, lasts: number): void {
    for (const place of this.trail) place.age += seconds;
    this.trail = [{ ...engine, age: 0 }, ...this.trail.filter(({ age }) => age < lasts)];
    drawWake(this.pen, this.trail, 0.25 + 0.75 * strength, 0.3 + 0.7 * size);
    this.pen.setVisible(strength > 0);
  }

  private leaveSmoke(engine: Point, seconds: number): void {
    this.smokeIn -= seconds;
    if (this.smokeIn > 0) return;
    this.smokeIn = SMOKE_SECONDS;
    this.dust.smoke(engine);
  }
}
