import Phaser from 'phaser';
import { createShip, type Ship } from '../art/ship';
import { clamp01 } from '../logic/ease';
import type { Point } from '../logic/lens';
import { drawWake } from './wake';

/** The ship is painted about 110 high. On the map it is tiny. */
const SCALE = 0.2;
const MIDDLE = 55 * SCALE;
/** Its way around a planet: this far outside of it, seen at a slant, and so quickly. */
const CIRCLE = { room: 17, tilt: 0.4, speed: 0.95 };
/** How strongly the ship is pulled to where it belongs. A bigger number is quicker. */
const PULL = 9;
/** On a long way it swings out to the side first, which bends its path. */
const SWING = 1.25;
const WAKE_PIECES = 30;
/** Away from the map: how quickly it speeds up, in pixels per second. */
const LEAVES = { from: 120, growth: 4.4, most: 3400 };

interface Place extends Point {
  size: number;
}

/** Your ship on the star map. It circles the planet that you picked. */
export class MapShip {
  private readonly ship: Ship;
  private readonly wake: Phaser.GameObjects.Graphics;
  private readonly at: Point;
  private readonly speed: Point = { x: 0, y: 0 };
  private turn = 0;
  private phase = Math.PI * 0.25;
  private place: Place;
  /** The newest place comes first. */
  private readonly path: Point[] = [];
  private leavesFor: number | undefined;

  /** @param depths behind a planet, and in front of it */
  constructor(
    scene: Phaser.Scene,
    start: Place,
    private readonly depths: { behind: number; front: number },
    private readonly isStill: () => boolean,
  ) {
    this.place = start;
    this.wake = scene.add.graphics().setBlendMode(Phaser.BlendModes.ADD);
    this.ship = createShip(scene, { style: 'painted', calm: isStill }).setScale(SCALE).setLegs(0).setPilot(true);
    this.at = this.onCircle();
    this.update(0);
  }

  flyTo(place: Place): void {
    if (place === this.place) return;
    this.place = place;
    if (this.isStill()) {
      Object.assign(this.at, this.onCircle());
      Object.assign(this.speed, { x: 0, y: 0 });
      this.path.length = 0;
      return;
    }
    const [dx, dy] = [place.x - this.at.x, place.y - this.at.y];
    // Always over the top, like a thrown ball.
    const side = dx >= 0 ? 1 : -1;
    this.speed.x += dy * SWING * side;
    this.speed.y -= Math.abs(dx) * SWING;
  }

  /** Off to the right, faster and faster. */
  leave(): void {
    this.leavesFor = 0;
  }

  get position(): Point {
    return this.at;
  }

  update(seconds: number): void {
    const { at, speed, place, ship } = this;
    if (this.leavesFor !== undefined) this.speedAway(seconds);
    else if (!this.isStill()) {
      this.phase += CIRCLE.speed * seconds;
      const goal = this.onCircle();
      // Small steps, so that a slow computer gets the same way as a fast one.
      const steps = Math.max(1, Math.ceil(seconds / 0.008));
      const step = seconds / steps;
      for (let i = 0; i < steps; i++) {
        speed.x += ((goal.x - at.x) * PULL - speed.x * 2 * Math.sqrt(PULL) * 0.86) * step;
        speed.y += ((goal.y - at.y) * PULL - speed.y * 2 * Math.sqrt(PULL) * 0.86) * step;
        at.x += speed.x * step;
        at.y += speed.y * step;
      }
    }
    const pace = Math.hypot(speed.x, speed.y);
    if (pace > 4) {
      const wanted = Math.atan2(speed.y, speed.x) + Math.PI / 2;
      this.turn += Phaser.Math.Angle.Wrap(wanted - this.turn) * (1 - Math.exp(-9 * seconds));
    }
    // Close to its planet, half of the way is behind it.
    const isNear = Math.hypot(at.x - place.x, at.y - place.y) < place.size + CIRCLE.room * 2;
    const isBehind = isNear && this.leavesFor === undefined && at.y < place.y - 1;
    const depth = isBehind ? this.depths.behind : this.depths.front;
    ship
      .setPosition(at.x - Math.sin(this.turn) * MIDDLE, at.y + Math.cos(this.turn) * MIDDLE)
      .setRotation(this.turn)
      .setFlame(this.isStill() ? 0 : clamp01(0.22 + pace / 420))
      .setDepth(depth);
    this.wake.setDepth(depth - 0.01);
    this.drawPath(pace);
  }

  private speedAway(seconds: number): void {
    const { at, speed } = this;
    this.leavesFor = (this.leavesFor ?? 0) + seconds;
    const wanted = Math.min(LEAVES.most, LEAVES.from * Math.exp(LEAVES.growth * this.leavesFor));
    const share = 1 - Math.exp(-7 * seconds);
    speed.x += (wanted - speed.x) * share;
    speed.y += (0 - speed.y) * share;
    at.x += speed.x * seconds;
    at.y += speed.y * seconds;
  }

  private onCircle(): Point {
    const { x, y, size } = this.place;
    const radius = size + CIRCLE.room;
    return { x: x + Math.cos(this.phase) * radius, y: y + Math.sin(this.phase) * radius * CIRCLE.tilt };
  }

  private drawPath(pace: number): void {
    const { path, at, turn } = this;
    // The light begins at the engine, not in the middle of the ship.
    path.unshift({ x: at.x - Math.sin(turn) * MIDDLE * 0.8, y: at.y + Math.cos(turn) * MIDDLE * 0.8 });
    path.length = Math.min(path.length, WAKE_PIECES);
    drawWake(this.wake, path, clamp01(0.3 + pace / 500), 0.42);
  }
}
