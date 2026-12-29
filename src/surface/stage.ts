import type Phaser from 'phaser';
import { REALITY, VIEW } from '../config/tuning';
import { pictureSize, sharpnessOf } from '../view';
import { RevealFilter } from './revealFilter';

type Camera = Phaser.Cameras.Scene2D.Camera;
type Drawable = Phaser.GameObjects.GameObject & { setDepth(depth: number): unknown };

/**
 * Two cameras look at the same place. One sees the world as we painted it. The
 * other sees the honest version, where invented things are only wireframe.
 *
 * Reality View slides the honest picture over the painted one. Things that were
 * really measured are in both, so they never change.
 */
export class Stage {
  readonly painted: Camera;
  readonly honest: Camera;
  private readonly filter: RevealFilter;
  private isOn = false;
  /** 0 is fully painted, 1 is fully honest. */
  private progress = 0;
  /**
   * The very first time, the graphics chip needs a moment to get ready for the
   * wave. So it is drawn invisibly for a few frames, while the curtain opens.
   */
  private rehearsals = 3;

  constructor(
    scene: Phaser.Scene,
    private readonly wantsStillness: () => boolean,
  ) {
    this.painted = scene.cameras.main;
    const { width, height } = pictureSize(sharpnessOf(scene));
    this.honest = scene.cameras.add(0, 0, width, height);
    this.honest.setBackgroundColor(REALITY.backgroundColor).setVisible(false);
    this.filter = new RevealFilter(this.honest);
    this.honest.filters.internal.add(this.filter);
  }

  get cameras(): readonly Camera[] {
    return [this.painted, this.honest];
  }

  get isRealityOn(): boolean {
    return this.isOn;
  }

  /** How much of the honest world is showing, from 0 to 1. */
  get realityAmount(): number {
    return this.progress;
  }

  /** Only part of the painted world. It disappears in Reality View. */
  addPainted<T extends Drawable>(object: T, depth: number): T {
    this.honest.ignore(object);
    return show(object, depth);
  }

  /** Only seen in Reality View, such as wireframes and dashed outlines. */
  addHonest<T extends Drawable>(object: T, depth: number): T {
    this.painted.ignore(object);
    return show(object, depth);
  }

  /** Really measured, so it looks the same in both. */
  addMeasured<T extends Drawable>(object: T, depth: number): T {
    return show(object, depth);
  }

  toggleReality(): void {
    this.isOn = !this.isOn;
  }

  /** @param center where the wave starts, in screen pixels. */
  update(seconds: number, center: { x: number; y: number }): void {
    const still = this.wantsStillness();
    const duration = still ? REALITY.fadeSeconds : REALITY.revealSeconds;
    const change = (seconds / duration) * (this.isOn ? 1 : -1);
    this.progress = Math.min(1, Math.max(0, this.progress + change));

    const isRehearsal = this.progress === 0 && this.rehearsals > 0;
    if (isRehearsal) this.rehearsals--;
    const isMoving = this.progress > 0 && this.progress < 1;
    this.honest.setVisible(this.progress > 0 || isRehearsal);
    this.painted.setVisible(this.progress < 1);
    this.filter.setActive(isMoving || isRehearsal);
    if (isRehearsal) this.filter.opacity = 0;
    if (!isMoving) return;

    const farthest = Math.hypot(
      Math.max(center.x, VIEW.width - center.x),
      Math.max(center.y, VIEW.height - center.y),
    );
    this.filter.centerX = center.x;
    this.filter.centerY = center.y;
    this.filter.radius = still ? farthest * 2 : easeInOut(this.progress) * (farthest + 60);
    this.filter.opacity = still ? this.progress : 1;
  }
}

/** Some things, such as glows, are made without a place on the screen. They get one here. */
function show<T extends Drawable>(object: T, depth: number): T {
  if (!object.displayList) object.addToDisplayList();
  object.setDepth(depth);
  return object;
}

function easeInOut(t: number): number {
  return t * t * (3 - 2 * t);
}
