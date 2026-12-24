import { REST } from '../config/tuning';

/**
 * Notices when the player stops to look around. After a while the explorer sits
 * down, the menus fade away and there is only the view and the music. The first
 * key press ends it at once.
 */
export class Rest {
  /** 0 is wide awake, 1 is sitting quietly. Changes smoothly. */
  amount = 0;
  private quietSeconds = 0;

  /** True as soon as the explorer has decided to sit down. */
  get isResting(): boolean {
    return this.quietSeconds >= REST.afterSeconds;
  }

  /** @param isBusy true while the player does anything at all. */
  update(seconds: number, isBusy: boolean): void {
    this.quietSeconds = isBusy ? 0 : this.quietSeconds + seconds;
    const goal = this.isResting ? 1 : 0;
    const speed = goal === 1 ? REST.settleSpeed : REST.wakeSpeed;
    this.amount += (goal - this.amount) * (1 - Math.exp(-speed * seconds));
  }
}
