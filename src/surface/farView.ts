import Phaser from 'phaser';
import { VIEW } from '../config/tuning';
import type { CameraRig } from './cameraRig';

type Placed = Phaser.GameObjects.GameObject & Phaser.GameObjects.Components.Transform & {
  scrollFactorX: number;
  scrollFactorY: number;
  visible: boolean;
};

interface Usual {
  object: Placed;
  x: number;
  y: number;
  scaleX: number;
  scaleY: number;
}

/**
 * When you step back from a tree with a mountain behind it, the tree gets small
 * and the mountain stays as big as it was. A camera that only zooms out would
 * shrink both, and the sky would not fill the picture any more.
 *
 * So whenever the view is wide, this class puts everything far away in its right
 * place for the length of one drawing, and back again after it. Nobody else has to
 * know: all pictures can go on thinking that the view never changes.
 */
export class FarView {
  private readonly moved: Usual[] = [];

  constructor(
    private readonly scene: Phaser.Scene,
    private readonly rig: CameraRig,
  ) {
    const { PRE_RENDER, RENDER, SHUTDOWN } = Phaser.Scenes.Events;
    scene.events.on(PRE_RENDER, this.stepBack).on(RENDER, this.putBack);
    scene.events.once(SHUTDOWN, () => {
      scene.events.off(PRE_RENDER, this.stepBack).off(RENDER, this.putBack);
    });
  }

  private readonly stepBack = (): void => {
    const { wide: back, scrollX, scrollY, zoom } = this.rig;
    if (back <= 0) return;
    const camera = this.scene.cameras.main;
    const middle = { x: VIEW.width / 2, y: VIEW.height / 2 };
    for (const object of this.scene.children.list as Placed[]) {
      const { scrollFactorX: closeness, scrollFactorY, x, y, scaleX, scaleY } = object;
      if (closeness === 1 || closeness === undefined || !object.visible) continue;
      this.moved.push({ object, x, y, scaleX, scaleY });
      // The camera makes everything this much smaller, and distant things need less of that.
      const grow = (1 + back) / (1 + closeness * back);
      const fromMiddleX = x - scrollX * closeness - middle.x;
      const fromMiddleY = y - scrollY * scrollFactorY - middle.y;
      object.x = camera.scrollX * closeness + middle.x / zoom + fromMiddleX * grow;
      object.y = camera.scrollY * scrollFactorY + middle.y / zoom + fromMiddleY * grow;
      object.setScale(scaleX * grow, scaleY * grow);
    }
  };

  private readonly putBack = (): void => {
    for (const { object, x, y, scaleX, scaleY } of this.moved) object.setPosition(x, y).setScale(scaleX, scaleY);
    this.moved.length = 0;
  };
}
