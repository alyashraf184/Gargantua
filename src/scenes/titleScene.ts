import { suitWith } from '../art/astronaut';
import { scarfOf } from '../data/scarves';
import { openTitleMenu } from '../ui/titleMenu';
import { BaseScene, SCENES } from './baseScene';
import { TitlePicture } from './titlePicture';

export class TitleScene extends BaseScene {
  private picture!: TitlePicture;

  constructor() {
    super(SCENES.title);
  }

  create(): void {
    const { audio, save, settings } = this.app;
    audio.setAmbience('title');
    this.picture = new TitlePicture(
      this,
      () => settings.values.reducedMotion,
      () => suitWith(scarfOf(settings.values.scarf, save.upgrades)),
    );
    const menu = openTitleMenu(this.app, {
      onNewGame: () => {
        save.startNewGame();
        this.goTo(SCENES.starMap);
      },
      onContinue: () => this.goTo(SCENES.starMap),
    });
    this.onEnd(() => menu.close());
    this.reveal();
  }

  override update(_time: number, delta: number): void {
    this.picture.update(this.secondsOf(delta));
  }
}
