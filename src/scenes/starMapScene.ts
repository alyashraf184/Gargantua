import { button, el } from '../ui/dom';
import { BaseScene, SCENES } from './baseScene';

export class StarMapScene extends BaseScene {
  constructor() {
    super(SCENES.starMap);
  }

  create(): void {
    const menu = this.app.ui.openMenu(
      el(
        'section',
        { className: 'screen', attributes: { 'aria-label': 'Star map' } },
        el('h2', { text: 'Star map' }),
        el(
          'nav',
          { className: 'menu' },
          button('Travel', () => this.goTo(SCENES.travel)),
          button('Back to title', () => this.goTo(SCENES.title)),
        ),
      ),
      { onEscape: () => this.goTo(SCENES.title) },
    );
    this.onEnd(() => menu.close());
    this.reveal();
  }
}
