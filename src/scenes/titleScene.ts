import { suitWith } from '../art/astronaut';
import { limaSuit } from '../art/camp/limaSuit';
import { HAT_ID } from '../data/camps';
import { PLANETS } from '../data/planets';
import { scarfOf } from '../data/scarves';
import { MESSAGES } from '../data/story';
import { lightsOn } from '../logic/goal';
import { MET_LIMA_ID, OPENING_ID } from '../logic/save';
import { openTitleMenu } from '../ui/titleMenu';
import type { MenuHandle } from '../ui/uiLayer';
import { BaseScene, SCENES, type SceneKey } from './baseScene';
import { TitlePicture, type Touched } from './titlePicture';

export class TitleScene extends BaseScene {
  private picture!: TitlePicture;
  private menu!: MenuHandle;
  private isLeaving = false;

  constructor() {
    super(SCENES.title);
  }

  create(): void {
    const { audio, save, settings } = this.app;
    this.isLeaving = false;
    audio.setAmbience('title');
    const { calmMode } = settings.values;
    const homes = [...lightsOn(PLANETS, save, calmMode)].map((index) => MESSAGES[index].planetId);
    this.picture = new TitlePicture(
      this,
      () => settings.values.reducedMotion,
      () => suitWith(scarfOf(settings.values.scarf, save.upgrades)),
      homes,
      save.steps.has(MET_LIMA_ID) ? limaSuit(save.steps.has(HAT_ID)) : undefined,
    );
    this.menu = openTitleMenu(this.app, {
      onNewGame: () => {
        save.startNewGame();
        this.goTo(SCENES.opening);
      },
      // An older game may have begun before there was a story.
      onContinue: () => (save.steps.has(OPENING_ID) ? void this.takeOff(SCENES.starMap) : this.goTo(SCENES.opening)),
      onLook: (x, y) => this.picture.lookAt(x, y),
      onTouch: (x, y) => this.hear(this.picture.touch(x, y), x, y),
      // The friends on the hill belonged to the old journey.
      onSaveErased: () => this.goTo(SCENES.title),
    });
    this.onEnd(() => {
      audio.setLoop('thruster', 0);
      this.menu.close();
    });
    this.reveal();
  }

  override update(_time: number, delta: number): void {
    this.picture.update(this.secondsOf(delta));
  }

  /** Nearly everything in the picture answers. The sky is a harp: the higher you touch it, the higher it sounds. */
  private hear(touched: Touched, x: number, y: number): void {
    const { audio } = this.app;
    const side = (x / 1280) * 2 - 1;
    switch (touched) {
      case 'explorer':
        audio.play('jump');
        audio.play('item');
        break;
      case 'ship':
        audio.setLoop('thruster', 0.35);
        this.time.delayedCall(320, () => !this.isLeaving && audio.setLoop('thruster', 0));
        audio.play('radio', { side });
        break;
      case 'star':
        audio.play('flare', { side, nearness: 0.35 });
        break;
      case 'friend':
        audio.play('jelly-happy', { side });
        break;
      case 'sky':
        audio.play('shard', { side, strength: 1 - y / 620 });
        break;
    }
  }

  /** The explorer runs to the ship, and off it goes. Any key makes it quicker. */
  private async takeOff(next: SceneKey): Promise<void> {
    if (this.isLeaving) return;
    this.isLeaving = true;
    const { audio, ui, settings } = this.app;
    if (settings.values.reducedMotion) return this.goTo(next);
    ui.setAsleep(true);
    this.menu.element.classList.add('title--leaves');
    this.time.delayedCall(420, () => audio.setLoop('thruster', 0.8));
    const isImpatient = new Promise<void>((done) => {
      const skip = (): void => done();
      for (const sign of ['keydown', 'pointerdown'] as const) {
        window.addEventListener(sign, skip, { once: true });
        this.onEnd(() => window.removeEventListener(sign, skip));
      }
    });
    await Promise.race([this.picture.launch(), isImpatient]);
    this.goTo(next);
  }
}
