import type Phaser from 'phaser';
import { VIEW } from '../config/tuning';
import { pictureSize, sharpnessOf } from '../view';

/**
 * Change the picture with a slow fade instead of a movement.
 *
 * It takes a photo of what the scene shows right now and lays it on top. Then
 * `change` can do anything it likes underneath while the photo fades away.
 */
export function crossfade(scene: Phaser.Scene, seconds: number, change: () => void): void {
  // Collected first, because the photo must not try to take a photo of itself.
  const everything = [...scene.children.list];
  // The photo has as many dots as the real picture, or it would look blurry.
  const sharpness = sharpnessOf(scene);
  const { width, height } = pictureSize(sharpness);
  const photo = scene.add.renderTexture(VIEW.width / 2, VIEW.height / 2, width, height);
  photo.setScale(1 / sharpness).camera.setOrigin(0).setZoom(sharpness);
  photo.draw(everything).render();
  change();
  scene.tweens.add({
    targets: photo,
    alpha: 0,
    duration: seconds * 1000,
    ease: 'Sine.easeInOut',
    onComplete: () => photo.destroy(),
  });
}
