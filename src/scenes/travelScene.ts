import { TRAVEL } from '../config/tuning';
import { button, el } from '../ui/dom';
import { BaseScene, SCENES } from './baseScene';
import type { SurfaceData } from './surfaceScene';

export class TravelScene extends BaseScene {
  constructor() {
    super(SCENES.travel);
  }

  create(data: SurfaceData): void {
    const arrive = (): void => this.goTo(SCENES.landing, data);
    const menu = this.app.ui.openMenu(
      el(
        'section',
        { className: 'screen', attributes: { 'aria-label': 'Traveling' } },
        el('h2', { text: 'Traveling...' }),
        button('Skip', arrive),
      ),
      { onEscape: arrive },
    );
    this.onEnd(() => menu.close());
    this.time.delayedCall(TRAVEL.seconds * 1000, arrive);
    this.reveal();
  }
}
