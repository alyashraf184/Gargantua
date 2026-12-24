import type Phaser from 'phaser';

/** The browser's drawing tool for one picture. */
export type Pen = CanvasRenderingContext2D;

/** Pictures are painted at twice their size on screen, so they stay sharp. */
export const DETAIL = 2;

export interface PictureSize {
  width: number;
  height: number;
  /** Where the painter's point (0, 0) sits inside the picture. */
  originX: number;
  originY: number;
}

/**
 * Paint a picture once and keep it under a name, like a file that never touches
 * the disk. Asking for the same name again reuses the finished picture.
 */
export function paintTexture(
  scene: Phaser.Scene,
  key: string,
  size: PictureSize,
  paint: (pen: Pen) => void,
): string {
  if (scene.textures.exists(key)) return key;
  const texture = scene.textures.createCanvas(key, size.width * DETAIL, size.height * DETAIL);
  if (!texture) throw new Error(`Could not create the picture "${key}".`);
  const pen = texture.context;
  pen.scale(DETAIL, DETAIL);
  pen.translate(size.originX, size.originY);
  paint(pen);
  texture.refresh();
  return key;
}

/** Put a painted picture on screen so that its (0, 0) point lands on x, y. */
export function placePicture(
  scene: Phaser.Scene,
  key: string,
  size: PictureSize,
  x = 0,
  y = 0,
): Phaser.GameObjects.Image {
  return scene.make
    .image({ x, y, key }, false)
    .setOrigin(size.originX / size.width, size.originY / size.height)
    .setScale(1 / DETAIL);
}
