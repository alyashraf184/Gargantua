import type Phaser from 'phaser';
import { VIEW } from './config/tuning';

/**
 * Everything in the game is placed on a view of 1280 by 720 pixels. The real picture
 * can have more dots than that (see logic/sharpness.ts). This file is the bridge.
 */

/** How many dots each of our pixels gets, side by side. */
export function sharpnessOf(scene: Phaser.Scene): number {
  return scene.scale.width / VIEW.width;
}

/** The size of the whole picture in dots. */
export function pictureSize(sharpness: number): { width: number; height: number } {
  return { width: VIEW.width * sharpness, height: VIEW.height * sharpness };
}

/**
 * Point a camera at a part of the world.
 *
 * @param x the left edge of the view at normal zoom
 * @param y the top edge of the view at normal zoom
 * @param zoom above 1 comes closer. The middle of the view stays where it is.
 */
export function aim(camera: Phaser.Cameras.Scene2D.Camera, x: number, y: number, zoom = 1): void {
  const total = zoom * sharpnessOf(camera.scene);
  // A camera grows its picture around one point. For more dots that has to be the
  // corner, and for a closer look the middle. This spot in between does both at once.
  const spot = total === 1 ? 0 : (0.5 * (zoom - 1)) / (total - 1);
  camera.setOrigin(spot).setZoom(total).setScroll(x, y);
}

/** What the player can see of the world right now. */
export interface Viewpoint {
  /** Top left corner of the usual view. */
  scrollX: number;
  scrollY: number;
  /** How far the view has stepped back. 0 is the usual view, and with 0.3 it shows 30% more. */
  back?: number;
}

/**
 * Points a camera at the same middle as `aim`, but it works from any distance.
 *
 * @param zoom below 1 is farther away
 */
export function aimFromAfar(camera: Phaser.Cameras.Scene2D.Camera, x: number, y: number, zoom: number): void {
  // So much more than usual fits into the picture on every side.
  const more = (1 / zoom - 1) / 2;
  camera
    .setOrigin(0)
    .setZoom(sharpnessOf(camera.scene) * zoom)
    .setScroll(x - VIEW.width * more, y - VIEW.height * more);
}

/** Where something in the world is on the screen. */
export function onScreen({ scrollX, scrollY, back = 0 }: Viewpoint, x: number, y: number): { x: number; y: number } {
  const middle = { x: VIEW.width / 2, y: VIEW.height / 2 };
  return {
    x: middle.x + (x - scrollX - middle.x) / (1 + back),
    y: middle.y + (y - scrollY - middle.y) / (1 + back),
  };
}

/** @param room for something that reaches this far to both sides */
export function canSee({ scrollX, back = 0 }: Pick<Viewpoint, 'scrollX' | 'back'>, x: number, room: number): boolean {
  const reach = room + (VIEW.width / 2) * back;
  return x > scrollX - reach && x < scrollX + VIEW.width + reach;
}
