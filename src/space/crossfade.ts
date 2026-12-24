import type Phaser from 'phaser';
import { VIEW } from '../config/tuning';

/**
 * Change the picture with a slow fade instead of a movement.
 *
 * It takes a photo of what the scene shows right now and lays it on top. Then
 * `change` can do anything it likes underneath while the photo fades away.
 */
export function crossfade(scene: Phaser.Scene, seconds: number, change: () => void): void {
  // Collected first, because the photo must not try to take a photo of itself.
  const everything = [...scene.children.list];
  const photo = scene.add.renderTexture(VIEW.width / 2, VIEW.height / 2, VIEW.width, VIEW.height);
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
