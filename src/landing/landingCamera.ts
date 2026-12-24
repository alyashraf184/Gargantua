import type Phaser from 'phaser';
import { LANDING, VIEW } from '../config/tuning';
import { aim } from '../view';

/** Where the ship is, as far as the camera cares. */
export interface Followed {
  x: number;
  height: number;
  fallSpeed: number;
}

const { camera: VIEWING } = LANDING;
/** The middle of the ship is this far above its feet. */
const SHIP_MIDDLE = 55;

/** Follows the ship down, and stops in time to show the ground. */
export class LandingCamera {
  private x = 0;
  private y = 0;
  private zoom = 1;

  constructor(private readonly camera: Phaser.Cameras.Scene2D.Camera) {}

  /** How far the view still is above its resting place on the ground. */
  get climb(): number {
    return lowest(VIEWING.zoomNear) - this.y;
  }

  get side(): number {
    return this.x;
  }

  /** Where something in the world is on the screen, and how large it looks there. */
  onScreen({ x, y }: { x: number; y: number }): { x: number; y: number; zoom: number } {
    const { zoom } = this;
    return { x: (x - this.x) * zoom + VIEW.width / 2, y: (y - this.y) * zoom + VIEW.height / 2, zoom };
  }

  /** @param seconds since the last frame. Leave it out to jump there at once. */
  follow(ship: Followed, calm: boolean, seconds = Infinity): void {
    const near = closenessToGround(ship.height);
    const wantedZoom = calm ? 1 : VIEWING.zoomFar + (VIEWING.zoomNear - VIEWING.zoomFar) * near;
    this.zoom += (wantedZoom - this.zoom) * ease(2.5, seconds);

    // The faster it falls, the more of the way down you see.
    const lookDown = VIEWING.below + (calm ? 0 : Math.min(VIEWING.lookDownMost, ship.fallSpeed * 0.35));
    const wantedY = Math.min(-ship.height - SHIP_MIDDLE + lookDown / this.zoom, lowest(this.zoom));
    this.x += (ship.x * VIEWING.sideways - this.x) * ease(5, seconds);
    this.y += (wantedY - this.y) * ease(9, seconds);
    aim(this.camera, this.x - VIEW.width / 2, this.y - VIEW.height / 2, this.zoom);
  }
}

/** 0 high up, 1 on the ground, with a soft start and end. */
export function closenessToGround(height: number): number {
  const share = Math.min(1, Math.max(0, 1 - (height - 60) / VIEWING.approachHeight));
  return share * share * (3 - 2 * share);
}

/** The lowest the middle of the view may go, so that the ground stays near the bottom. */
function lowest(zoom: number): number {
  return -((VIEWING.groundLine - 0.5) * VIEW.height) / zoom;
}

/** What share of the remaining way to go in this frame. The same at any frame rate. */
function ease(speed: number, seconds: number): number {
  return 1 - Math.exp(-speed * seconds);
}
