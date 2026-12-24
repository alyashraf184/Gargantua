import { openTitleMenu } from '../ui/titleMenu';
import { BaseScene, SCENES } from './baseScene';

export class TitleScene extends BaseScene {
  constructor() {
    super(SCENES.title);
  }

  create(): void {
    const menu = openTitleMenu(this.app, {
      onNewGame: () => {
        this.app.save.startNewGame();
        this.goTo(SCENES.starMap);
      },
      onContinue: () => this.goTo(SCENES.starMap),
    });
    this.onEnd(() => menu.close());
    this.reveal();
  }
}
