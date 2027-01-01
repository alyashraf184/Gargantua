import type { ScanTarget } from '../data/types';
import type { Services } from '../services';
import '../styles/discovery.css';
import { el } from './dom';
import { framedLook } from './lookPicture';
import type { Obstacle } from './obstacles';
import { tagBadge } from './tag';

/**
 * What you see right after a scan: one line with the name of the find. The game
 * goes on behind it. Whoever wants to know more can open the whole card.
 */
export class DiscoveryBanner implements Obstacle {
  readonly element = el('div', { className: 'hud-box discovery', attributes: { role: 'status' } });
  private readonly remove: () => void;

  constructor(app: Services) {
    this.remove = app.ui.attach(this.element);
  }

  isShown(): boolean {
    return this.element.classList.contains('discovery--on');
  }

  show(target: ScanTarget): void {
    this.element.replaceChildren(
      framedLook(target.look, target.tag),
      tagBadge(target.tag),
      el('span', { className: 'discovery__title', text: target.title }),
      el('span', { className: 'discovery__more' }, el('kbd', { text: 'L' }), 'Read more'),
    );
    this.element.classList.add('discovery--on');
  }

  hide(): void {
    this.element.classList.remove('discovery--on');
  }

  destroy(): void {
    this.remove();
  }
}
