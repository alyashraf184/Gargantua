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
