import { SCENE_FADE } from '../config/tuning';

/**
 * A black sheet that fades in and out between scenes. While it is closed the
 * next scene can draw its art without the player seeing a half-built picture.
 */
export class Curtain {
  private busy = false;

  constructor(private readonly element: HTMLElement) {}

  /** True from the moment it starts closing until it has fully opened again. */
  get isBusy(): boolean {
    return this.busy;
  }

  close(): Promise<void> {
    this.busy = true;
    return this.fade(1, SCENE_FADE.outSeconds);
  }

  async open(): Promise<void> {
    await this.fade(0, SCENE_FADE.inSeconds);
    this.busy = false;
  }

  private fade(opacity: number, seconds: number): Promise<void> {
    this.element.style.transition = `opacity ${seconds}s ease`;
    this.element.style.opacity = String(opacity);
    return new Promise((resolve) => window.setTimeout(resolve, seconds * 1000));
  }
}
