import { button, el } from '../ui/dom';
import { BaseScene, SCENES } from './baseScene';

export class LandingScene extends BaseScene {
  constructor() {
    super(SCENES.landing);
  }

  create(): void {
    const menu = this.app.ui.openMenu(
      el(
        'section',
        { className: 'screen', attributes: { 'aria-label': 'Landing' } },
        el('h2', { text: 'Landing' }),
        button('Touch down', () => this.goTo(SCENES.surface)),
      ),
    );
    this.onEnd(() => menu.close());
    this.reveal();
  }
}
