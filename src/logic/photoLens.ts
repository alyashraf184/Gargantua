import { clamp01 } from './ease';

/** Below 1 you see more of the world, and above 1 you are closer. */
const ZOOM = { widest: 0.72, closest: 2.6, perSecond: 1.35 };
/** Pixels per second at the usual size. */
const PAN = 560;
/** How quickly the view follows your wishes. */
const SOFT = 9;

export interface LensWish {
  /** From -1 to 1. */
  x: number;
  y: number;
  /** 1 comes closer, and -1 goes farther away. */
  zoom: number;
}

/** Where the camera of the photo mode looks, compared with the usual view. It glides to where you want it. */
export class PhotoLens {
  x = 0;
  y = 0;
  zoom = 1;
  private readonly goal = { x: 0, y: 0, zoom: 1 };

  /** @param reach how far away from the explorer the camera may go */
  constructor(private readonly reach: { x: number; y: number }) {}

  update({ x, y, zoom }: LensWish, seconds: number): void {
    const { goal } = this;
    const step = (PAN / goal.zoom) * seconds;
    this.pan(x * step, y * step);
    this.zoomBy(ZOOM.perSecond ** (zoom * seconds * 3));
    const share = clamp01(1 - Math.exp(-SOFT * seconds));
    this.x += (goal.x - this.x) * share;
    this.y += (goal.y - this.y) * share;
    this.zoom += (goal.zoom - this.zoom) * share;
  }

  /** In pixels of the world. */
  pan(x: number, y: number): void {
    const { goal, reach } = this;
    goal.x = Math.max(-reach.x, Math.min(reach.x, goal.x + x));
    goal.y = Math.max(-reach.y, Math.min(reach.y, goal.y + y));
  }

  /** @param factor above 1 comes closer */
  zoomBy(factor: number): void {
    this.goal.zoom = Math.max(ZOOM.widest, Math.min(ZOOM.closest, this.goal.zoom * factor));
  }
}
