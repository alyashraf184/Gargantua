import { CAMERA, VIEW } from '../config/tuning';

type Camera = Phaser.Cameras.Scene2D.Camera;

/** Moves one or more cameras together, so the view glides after the player. */
export class CameraRig {
  private x: number;
  private y: number;
  private ahead = 0;

  constructor(
    private readonly cameras: readonly Camera[],
    private readonly world: { width: number; height: number },
    start: { x: number; y: number },
  ) {
    this.x = start.x;
    this.y = start.y;
    this.place();
  }

  /** Top left corner of what is on screen. */
  get scrollX(): number {
    return clamp(this.x + this.ahead - VIEW.width / 2, 0, this.world.width - VIEW.width);
  }

  get scrollY(): number {
    return clamp(this.y - CAMERA.feetLine, 0, this.world.height - VIEW.height);
  }

  follow(target: { x: number; y: number }, walking: -1 | 0 | 1, seconds: number): void {
    // This formula closes the same share of the gap per second at any frame rate.
    const shareX = 1 - Math.exp(-CAMERA.followX * seconds);
    const shareY = 1 - Math.exp(-CAMERA.followY * seconds);
    this.x += (target.x - this.x) * shareX;
    this.y += (target.y - this.y) * shareY;
    this.ahead += (walking * CAMERA.lookAhead - this.ahead) * shareX * 0.4;
    this.place();
  }

  /** Move straight to a spot, without gliding. */
  jumpTo(target: { x: number; y: number }): void {
    this.x = target.x;
    this.y = target.y;
    this.ahead = 0;
    this.place();
  }

  private place(): void {
    for (const camera of this.cameras) camera.setScroll(this.scrollX, this.scrollY);
  }
}

function clamp(value: number, low: number, high: number): number {
  return Math.min(high, Math.max(low, value));
}
