import Phaser from 'phaser';
import { services, type Services } from '../services';

export const SCENES = {
  title: 'Title',
  starMap: 'StarMap',
  travel: 'Travel',
  landing: 'Landing',
  surface: 'Surface',
  ending: 'Ending',
} as const;

export type SceneKey = (typeof SCENES)[keyof typeof SCENES];

/** What every scene in the game has in common. */
export abstract class BaseScene extends Phaser.Scene {
  protected get app(): Services {
    return services();
  }

  /**
   * Phaser reuses a scene object when it runs again, so anything a scene adds
   * outside of Phaser (such as HTML) has to be removed when the scene ends.
   */
  protected onEnd(cleanUp: () => void): void {
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, cleanUp);
  }

  /** Fade to black, then switch to another scene. Extra calls are ignored. */
  protected goTo(key: SceneKey, data: object = {}): void {
    const { curtain, keys } = this.app;
    if (curtain.isBusy) return;
    keys.releaseAll();
    void curtain.close().then(() => this.scene.start(key, data));
  }

  /** Call at the end of create(), once the scene is ready to be seen. */
  protected reveal(): void {
    void this.app.curtain.open();
  }
}
