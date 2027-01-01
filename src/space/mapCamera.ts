import type Phaser from 'phaser';
import { VIEW } from '../config/tuning';
import { between, ramp } from '../logic/ease';
import type { Point } from '../logic/lens';
import { aim } from '../view';

const MIDDLE: Point = { x: VIEW.width / 2, y: VIEW.height / 2 };
/** The map starts a bit farther away, and comes closer while its orbits draw themselves. */
const ARRIVES_FROM = 0.9;
/** How much closer the view goes for the planet you picked, and how far it leans over to it. */
const LEANS = { zoom: 1.04, across: 0.1, up: 0.045, speed: 2.6 };
/** The view follows the mouse by this many pixels. */
const FOLLOWS: Point = { x: 11, y: 5 };
/** On the way out, the view stays with the ship. It ends where the next picture begins. */
const LEAVES = { zoom: 2.8, seconds: 0.8, shipAt: { x: 300, y: 360 } };

/**
 * The eye of the star map. It leans toward the planet you picked, follows the mouse a
 * little, and in the end it flies along with your ship.
 */
export class MapCamera {
  /** What is in the middle of the picture. */
  private readonly at: Point = { ...MIDDLE };
  private zoom = ARRIVES_FROM;
  private readonly mouse: Point = { x: 0, y: 0 };
  private chosen: Point | undefined;
  private leaving: { from: Point; zoom: number; seconds: number; ship: () => Point } | undefined;
  /** True while something important happens and nothing else may move. */
  isHeld = false;

  constructor(
    private readonly camera: Phaser.Cameras.Scene2D.Camera,
    private readonly isStill: () => boolean,
  ) {
    if (isStill()) this.zoom = 1;
    this.apply();
  }

  /** The place of the mouse, in pixels of our own. */
  lookAt({ x, y }: Point): void {
    this.mouse.x = (x / VIEW.width) * 2 - 1;
    this.mouse.y = (y / VIEW.height) * 2 - 1;
  }

  leanTo(place: Point | undefined): void {
    this.chosen = place;
  }

  /** @param ship where it is right now, on the map */
  leaveWith(ship: () => Point): void {
    this.leaving = { from: { ...this.at }, zoom: this.zoom, seconds: 0, ship };
  }

  update(seconds: number): void {
    const { leaving } = this;
    if (leaving) {
      leaving.seconds += seconds;
      const share = ramp(leaving.seconds, 0, LEAVES.seconds);
      this.zoom = leaving.zoom * (LEAVES.zoom / leaving.zoom) ** share;
      const { x, y } = leaving.ship();
      this.at.x = between(leaving.from.x, x + (MIDDLE.x - LEAVES.shipAt.x) / this.zoom, share);
      this.at.y = between(leaving.from.y, y + (MIDDLE.y - LEAVES.shipAt.y) / this.zoom, share);
    } else {
      const isQuiet = this.isStill() || this.isHeld;
      const { chosen, mouse } = this;
      const goal = {
        x: MIDDLE.x + (isQuiet ? 0 : mouse.x * FOLLOWS.x + (chosen ? (chosen.x - MIDDLE.x) * LEANS.across : 0)),
        y: MIDDLE.y + (isQuiet ? 0 : mouse.y * FOLLOWS.y + (chosen ? (chosen.y - MIDDLE.y) * LEANS.up : 0)),
        zoom: isQuiet || !chosen ? 1 : LEANS.zoom,
      };
      const share = this.isStill() ? 1 : 1 - Math.exp(-LEANS.speed * seconds);
      this.at.x += (goal.x - this.at.x) * share;
      this.at.y += (goal.y - this.at.y) * share;
      this.zoom += (goal.zoom - this.zoom) * share;
    }
    this.apply();
  }

  /** How much bigger than usual everything looks. */
  get closeness(): number {
    return this.zoom;
  }

  /** How far the middle of the picture is away from the middle of the map. */
  get offset(): Point {
    return { x: this.at.x - MIDDLE.x, y: this.at.y - MIDDLE.y };
  }

  /** Where a place of the map is on the screen. */
  toScreen({ x, y }: Point): Point {
    return { x: MIDDLE.x + (x - this.at.x) * this.zoom, y: MIDDLE.y + (y - this.at.y) * this.zoom };
  }

  /** Which place of the map is at this place of the screen. */
  toMap({ x, y }: Point): Point {
    return { x: this.at.x + (x - MIDDLE.x) / this.zoom, y: this.at.y + (y - MIDDLE.y) / this.zoom };
  }

  private apply(): void {
    const { x, y } = this.offset;
    aim(this.camera, x, y, this.zoom);
  }
}
