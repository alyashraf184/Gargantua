import type { UiLayer } from './uiLayer';

const TICK_MS = 100;

/**
 * Takes a message away after a while. The time stands still while a window lies on
 * top of the message, so nobody misses what they could not see.
 */
export class ReadingTimer {
  private ticking = 0;

  constructor(private readonly ui: UiLayer) {}

  start(seconds: number, then: () => void): void {
    this.stop();
    const windows = this.ui.openMenus;
    let left = seconds * 1000;
    this.ticking = window.setInterval(() => {
      if (this.ui.openMenus > windows) return;
      left -= TICK_MS;
      if (left > 0) return;
      this.stop();
      then();
    }, TICK_MS);
  }

  stop(): void {
    window.clearInterval(this.ticking);
  }
}
