import { button, el } from '../ui/dom';
import { BaseScene, SCENES } from './baseScene';

export class SurfaceScene extends BaseScene {
  constructor() {
    super(SCENES.surface);
  }

  create(): void {
    const menu = this.app.ui.openMenu(
      el(
        'section',
        { className: 'screen', attributes: { 'aria-label': 'Planet surface' } },
        el('h2', { text: 'Surface' }),
        button('Back to the ship', () => this.goTo(SCENES.starMap)),
      ),
    );
    this.onEnd(() => menu.close());
    this.reveal();
  }
}
