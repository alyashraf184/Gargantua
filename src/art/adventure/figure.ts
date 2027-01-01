import type Phaser from 'phaser';
import { addTagged } from '../honest';
import type { Tag } from '../../data/types';
import type { PictureKit } from '../kit';
import { keepBright } from '../selfLit';

type Image = Phaser.GameObjects.Image;

export interface FigureLook {
  /** Nearly everything that moves is imagined, so that is what you get without this. */
  tag?: Tag;
  width: number;
  height: number;
  /** The point inside the picture that is moved around. In the middle if left out. */
  pivot?: { x: number; y: number };
  depth: number;
  draw: (context: CanvasRenderingContext2D) => void;
  outline: Path2D;
  net?: Path2D;
  isHollow?: true;
  /** It has a light of its own, so the night does not make it darker. */
  isSelfLit?: true;
}

/** Where a figure is and how it is turned. */
export interface Pose {
  x: number;
  y: number;
  turn?: number;
  scaleX?: number;
  scaleY?: number;
  alpha?: number;
}

/**
 * One moving part of something: a painted picture and its twin for Reality View,
 * which always move together.
 */
export class Figure {
  private readonly images: readonly Image[];
  private isShown = true;

  constructor(kit: PictureKit, look: FigureLook) {
    const { width, height, pivot = { x: width / 2, y: height / 2 } } = look;
    this.images = addTagged(kit, { x: 0, y: 0, ...look, tag: look.tag ?? 'imagined' });
    for (const image of this.images) image.setOrigin(pivot.x / width, pivot.y / height);
    if (look.isSelfLit) this.images.forEach(keepBright);
    this.hide();
  }

  place({ x, y, turn = 0, scaleX = 1, scaleY = 1, alpha = 1 }: Pose): void {
    this.isShown = true;
    for (const image of this.images) {
      image.setVisible(true).setPosition(x, y).setRotation(turn).setScale(scaleX, scaleY).setAlpha(alpha);
    }
  }

  hide(): void {
    if (!this.isShown) return;
    this.isShown = false;
    for (const image of this.images) image.setVisible(false);
  }
}
