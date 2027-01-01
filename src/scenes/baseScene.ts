import Phaser from 'phaser';
import type { Point } from '../logic/lens';
import { services, type Services } from '../services';
import { hideToast } from '../ui/toast';
import { aim } from '../view';

export const SCENES = {
  title: 'Title',
  opening: 'Opening',
  starMap: 'StarMap',
  travel: 'Travel',
  flight: 'Flight',
  landing: 'Landing',
  surface: 'Surface',
  ending: 'Ending',
} as const;

export type SceneKey = (typeof SCENES)[keyof typeof SCENES];

/** The game says this while the screen is black between two scenes. */
export const BETWEEN_SCENES = 'between-scenes';

const LONGEST_FRAME = 0.1;

/** What every scene in the game has in common. */
export abstract class BaseScene extends Phaser.Scene {
  protected get app(): Services {
    return services();
  }

  /** Phaser calls this first whenever a scene starts, right before create(). */
  init(): void {
    aim(this.cameras.main, 0, 0);
  }

  /**
   * Phaser reuses a scene object when it runs again, so anything a scene adds
   * outside of Phaser (such as HTML) has to be removed when the scene ends.
   */
  protected onEnd(cleanUp: () => void): void {
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, cleanUp);
  }

  /**
   * Fade to black, then switch to another scene. Extra calls are ignored. While
   * it fades, nothing listens any more, and no window comes along.
   *
   * @param around a place on the screen. A circle closes around it, instead of a fade.
   */
  protected goTo(key: SceneKey, data: object = {}, around?: Point): void {
    const { curtain, keys, ui } = this.app;
    if (curtain.isBusy) return;
    keys.releaseAll();
    ui.setAsleep(true);
    void curtain.close(around).then(() => {
      ui.closeAll();
      ui.setAsleep(false);
      hideToast();
      this.game.events.emit(BETWEEN_SCENES);
      this.scene.start(key, data);
    });
  }

  /**
   * The length of a frame in seconds. After a break, such as a hidden tab, one
   * frame can be very long. Then time simply stood still.
   */
  protected secondsOf(delta: number): number {
    return Math.min(delta / 1000, LONGEST_FRAME);
  }

  /** Call at the end of create(), once the scene is ready to be seen. */
  protected reveal(around?: Point): void {
    void this.app.curtain.open(around);
  }
}
