import { addDeepField } from '../space/deepField';
import { ApproachView } from '../space/ending/approachView';
import { Director } from '../space/ending/director';
import { readFinalCard } from '../space/ending/finalCard';
import { fly } from '../space/ending/flight';
import { rollCredits, sayClosingLine } from '../space/ending/goodbye';
import { inviteLastLook, lookThrough } from '../space/ending/lastLook';
import { lastScan, showName } from '../space/ending/lastScan';
import { HerShip } from '../space/ending/herShip';
import { meetLima } from '../space/ending/meetLima';
import { ShipFromBehind } from '../space/ending/shipFromBehind';
import type { Stage } from '../space/ending/stage';
import '../styles/ending.css';
import { openPauseMenu } from '../ui/pauseMenu';
import { BaseScene, SCENES } from './baseScene';

/**
 * The end of the game. The scene itself only sets the stage. What happens on
 * it is told step by step in tell(), and each step lives in space/ending.
 */
export class EndingScene extends BaseScene {
  private director = new Director();

  constructor() {
    super(SCENES.ending);
  }

  create(): void {
    const { audio, settings } = this.app;
    audio.setAmbience('ending');
    audio.setAmbienceLevel(1);

    this.director = new Director();
    const view = new ApproachView();
    addDeepField(this, view.field);
    const her = new HerShip(this, () => settings.values.reducedMotion);
    const ship = new ShipFromBehind(this);
    const stopWatching = settings.watch(({ reducedMotion }) => {
      view.field.twinkle = reducedMotion ? 0 : 1;
    });

    this.onEnd(() => {
      stopWatching();
      ship.dispose();
      audio.setAmbienceLevel(1);
      audio.setRealityView(false);
    });

    void this.tell({
      scene: this,
      app: this.app,
      director: this.director,
      view,
      ship,
      her,
      get isStill() {
        return settings.values.reducedMotion;
      },
      onEnd: (cleanUp) => this.onEnd(cleanUp),
      pause: () => this.pause(),
    });
    this.reveal();
  }

  override update(_time: number, delta: number): void {
    if (this.app.keys.takePress('pause')) this.pause();
    this.director.update(this.secondsOf(delta));
  }

  /** The whole story, in order. If the scene ends early, it simply stops. */
  private async tell(stage: Stage): Promise<void> {
    await fly(stage);
    const hideName = await showName(stage);
    hideName();
    await meetLima(stage);
    await lastScan(stage);
    await readFinalCard(stage);
    await inviteLastLook(stage);
    await lookThrough(stage);
    await sayClosingLine(stage);
    await rollCredits(stage);
    this.goTo(SCENES.starMap);
  }

  private pause(): void {
    if (this.director.isPaused || this.app.curtain.isBusy) return;
    this.setPaused(true);
    openPauseMenu(this.app, {
      doing: 'last-flight',
      onResume: () => this.setPaused(false),
      onLeave: () => this.goTo(SCENES.starMap),
      leaveLabel: 'Back to the star map',
    });
  }

  private setPaused(isPaused: boolean): void {
    this.director.isPaused = isPaused;
    if (isPaused) {
      this.tweens.pauseAll();
      this.app.audio.setLoop('scan', 0); // in case the last scan was running
    } else {
      this.tweens.resumeAll();
    }
  }
}
