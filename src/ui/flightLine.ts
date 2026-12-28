import { el } from './dom';

/** How far the ship has come: a thin line with the singing stones on it. */
export class FlightLine {
  readonly element: HTMLElement;
  private readonly done = el('span', { className: 'flight-line__done' });
  private readonly stones: readonly HTMLElement[];
  /** In tenths of a percent, so that the page only changes when somebody could see it. */
  private shown = -1;
  private stonesShown = -1;

  /**
   * @param goal the name of the planet at the end
   * @param stones where the stones are on the line, from 0 to 1
   */
  constructor(
    private readonly goal: string,
    stones: readonly number[],
  ) {
    this.stones = stones.map((at) => {
      const stone = el('span', { className: 'flight-line__stone' });
      stone.style.left = `${at * 100}%`;
      return stone;
    });
    this.element = el(
      'div',
      { className: 'hud-box flight-line', attributes: { role: 'img' } },
      el('span', { className: 'flight-line__way' }, this.done, ...this.stones),
      el('span', { className: 'flight-line__goal', text: goal }),
    );
  }

  /** Fine to call every frame. @param progress from 0 to 1 */
  set(progress: number, stonesPassed: number): void {
    const next = Math.round(progress * 1000);
    if (next !== this.shown) {
      this.shown = next;
      this.done.style.width = `${next / 10}%`;
      const percent = Math.floor(next / 100) * 10;
      this.element.setAttribute('aria-label', `${percent}% of the way to ${this.goal}`);
    }
    if (stonesPassed === this.stonesShown) return;
    this.stonesShown = stonesPassed;
    this.stones.forEach((it, i) => it.classList.toggle('flight-line__stone--awake', i < stonesPassed));
  }
}
