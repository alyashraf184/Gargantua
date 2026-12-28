import { DISCOVERY } from '../config/tuning';
import type { ScanTarget } from '../data/types';
import type { Services } from '../services';
import '../styles/discovery.css';
import { pebbles } from './agate';
import { el } from './dom';
import { framedLook } from './lookPicture';
import type { Obstacle } from './obstacles';
import { ReadingTimer } from './readingTimer';
import { tagBadge } from './tag';

/**
 * What you see right after a scan: the find, its name and one sentence. The game
 * goes on behind it. Whoever wants to know more can open the whole card.
 */
export class DiscoveryBanner implements Obstacle {
  readonly element = el('div', { className: 'panel discovery', attributes: { role: 'status' } });
  private readonly remove: () => void;
  private readonly timer: ReadingTimer;
  private target: ScanTarget | undefined;

  constructor(app: Services) {
    this.remove = app.ui.attach(this.element);
    this.timer = new ReadingTimer(app.ui);
  }

  /** What is on the screen right now, if anything is. */
  get shown(): ScanTarget | undefined {
    return this.target;
  }

  isShown(): boolean {
    return this.target !== undefined;
  }

  show(target: ScanTarget, found: number, total: number): void {
    this.target = target;
    this.element.replaceChildren(
      framedLook(target.look, target.tag),
      el(
        'div',
        { className: 'discovery__words' },
        el('p', { className: 'discovery__line' }, tagBadge(target.tag), pebbles(found, total)),
        el('p', { className: 'discovery__title', text: target.title }),
        el('p', { className: 'discovery__compare', text: target.compare }),
        el('p', { className: 'discovery__more' }, el('kbd', { text: 'L' }), 'Read more'),
      ),
    );
    this.element.classList.remove('discovery--on');
    // Reading the size makes the browser play the entrance again for the next find.
    void this.element.offsetWidth;
    this.element.classList.add('discovery--on');
    this.timer.start(DISCOVERY.showSeconds, () => this.hide());
  }

  hide(): void {
    this.timer.stop();
    this.target = undefined;
    this.element.classList.remove('discovery--on');
  }

  destroy(): void {
    this.timer.stop();
    this.remove();
  }
}
