import { button, el } from '../ui/dom';
import { BaseScene, SCENES } from './baseScene';

export class TitleScene extends BaseScene {
  constructor() {
    super(SCENES.title);
  }

  create(): void {
    const menu = this.app.ui.openMenu(
      el(
        'section',
        { className: 'screen title-screen', attributes: { 'aria-label': 'Title screen' } },
        el('h1', { text: 'Gargantua' }),
        el('nav', { className: 'menu' }, button('New Game', () => this.goTo(SCENES.starMap))),
      ),
    );
    this.onEnd(() => menu.close());
    this.reveal();
  }
}
