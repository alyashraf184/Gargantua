import { suitWith } from '../art/astronaut';
import { scarfOf } from '../data/scarves';
import { OPENING_ID } from '../logic/save';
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
        this.goTo(SCENES.opening);
      },
      // An older game may have begun before there was a story.
      onContinue: () => this.goTo(save.steps.has(OPENING_ID) ? SCENES.starMap : SCENES.opening),
    });
    this.onEnd(() => menu.close());
    this.reveal();
  }

  override update(_time: number, delta: number): void {
    this.picture.update(this.secondsOf(delta));
  }
}
