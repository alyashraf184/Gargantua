import Phaser from 'phaser';
import { LANDING } from '../config/tuning';
import { praiseFor } from '../data/landingMessages';
import { planetById } from '../data/planets';
import type { Planet } from '../data/types';
import { Cockpit } from '../landing/cockpit';
import { openBumpCard, openDownBanner, openSkipHint } from '../landing/landingCards';
import { LandingHud } from '../landing/landingHud';
import { landingGoal } from '../logic/goal';
import { GoalBar } from '../ui/goalBar';
import { LandingSounds } from '../landing/landingSounds';
import { LandingWorld, type ShipPose } from '../landing/landingWorld';
import { liftPose } from '../landing/liftPose';
import { PromptGuide } from '../landing/promptGuide';
import { Bounce } from '../logic/bounce';
import { Descent } from '../logic/descent';
import { relativeGravity } from '../logic/gravity';
import { landingId, wasLandedOn } from '../logic/flight/saved';
import { isUnderControl, landingAdvice, startHeight, type LandingFault, type Touchdown } from '../logic/lander';
import { isNewLesson, openLesson } from '../ui/lessonCard';
import { openPauseMenu } from '../ui/pauseMenu';
import type { MenuHandle } from '../ui/uiLayer';
import { BaseScene, SCENES } from './baseScene';
import type { StarMapData } from './starMapScene';
import type { SurfaceData } from './surfaceScene';

type Stage =
  /** On the way down, flown by you or by the autopilot. */
  | 'flying'
  /** Touched the ground too hard. The ship hops, a card explains. */
  | 'bumped'
  /** Going back up for another try. */
  | 'lifting'
  /** Safely down. Next stop: the surface. */
  | 'down';

/** The picture comes first, and then the words. */
const FIRST_LESSON_MS = 1100;

export class LandingScene extends BaseScene {
  /** Remembers which controls you know, for as long as the game is open. */
  private readonly guide = new PromptGuide();

  private planet!: Planet;
  private gravity = 1;
  private world!: LandingWorld;
  private hud!: LandingHud;
  private sounds!: LandingSounds;
  private cockpit!: Cockpit;

  private stage: Stage = 'flying';
  /** Seconds since the current stage began. */
  private stageSeconds = 0;
  private descent!: Descent;
  private bounce: Bounce | null = null;
  private bumps = 0;
  /** The card, hint or banner that is listening to the keyboard, if any. */
  private card: MenuHandle | null = null;
  private pauseMenu: MenuHandle | null = null;

  constructor() {
    super(SCENES.landing);
  }

  create({ planetId }: SurfaceData): void {
    const { ui, keys, settings, audio, save } = this.app;
    this.planet = planetById(planetId);
    this.gravity = relativeGravity(this.planet.massEarths.value, this.planet.radiusEarths.value);
    this.bumps = 0;
    this.bounce = null;
    this.card = null;
    this.pauseMenu = null;

    this.cockpit = new Cockpit(keys, this.gravity);
    this.startDescent(false);
    const isCalm = (): boolean => settings.values.reducedMotion;
    this.world = new LandingWorld(this, this.planet, startHeight(this.gravity), isCalm);
    this.hud = new LandingHud(ui, this.planet.name, this.gravity, this.maySkip ? () => this.skip() : undefined);
    this.sounds = new LandingSounds(audio, this.planet, save);
    const goal = new GoalBar(ui, 'landing');
    // The ship begins at the upper edge, so nothing may stand in front of it.
    goal.set({ ...landingGoal(this.planet, save.steps), isSoft: true });
    this.onEnd(() => goal.destroy());
    this.world.draw(this.flyingPose(), 0, Infinity);

    const pauseWhenAway = (): void => {
      if (!this.card && !this.cockpit.isAutopilot) this.pause('away');
    };
    const { HIDDEN, BLUR } = Phaser.Core.Events;
    this.game.events.on(HIDDEN, pauseWhenAway).on(BLUR, pauseWhenAway);
    this.onEnd(() => {
      this.game.events.off(HIDDEN, pauseWhenAway).off(BLUR, pauseWhenAway);
      this.sounds.engineOff();
      this.closeCard();
      this.hud.destroy();
      this.world.destroy();
    });
    this.reveal();
    // Somebody may have gone to another window while the land was being painted.
    if (!document.hasFocus()) pauseWhenAway();
    if (isNewLesson(this.app, 'landing')) this.time.delayedCall(FIRST_LESSON_MS, () => this.teach());
  }

  /** The very first landing. The ship hangs in the sky until you know how to steer. */
  private teach(): void {
    if (this.pauseMenu?.isOpen || this.card || this.cockpit.isAutopilot || this.app.curtain.isBusy) return;
    const { x, y } = this.world.shipOnScreen;
    this.sounds.engineOff();
    this.app.keys.releaseAll();
    this.scene.pause();
    this.pauseMenu = openLesson(this.app, 'landing', { x, y, radius: 95 }, undefined, () => this.scene.resume());
  }

  override update(_time: number, delta: number): void {
    const { keys } = this.app;
    if (keys.takePress('pause')) return this.pause();
    if (keys.takePress('skip')) this.skip();
    const seconds = this.secondsOf(delta);
    this.stageSeconds += seconds;
    if (this.stage === 'flying') this.fly(seconds);
    else if (this.stage === 'lifting') this.lift(seconds);
    else if (this.stage === 'bumped') this.hop(seconds);
    else this.settle(seconds);
  }

  /* ---------- flying ---------- */

  private startDescent(withHelp: boolean): void {
    this.descent = new Descent({
      relativeGravity: this.gravity,
      visitOrder: this.planet.visitOrder,
      attempt: this.bumps,
    });
    this.cockpit.changePilot(withHelp || this.app.settings.values.autoLand);
    this.guide.startDescent(startHeight(this.gravity));
    this.enter('flying');
  }

  private fly(seconds: number): void {
    const { descent, cockpit } = this;
    descent.advance(seconds, (lander) => cockpit.steer(lander));
    this.sounds.fly(cockpit.controls.thrust, descent.lander.height);

    this.world.draw(this.flyingPose(), seconds);
    this.showInstruments(seconds);
    this.offerSkip();
    if (descent.touchdown) this.touchDown(descent.touchdown);
  }

  private flyingPose(): ShipPose {
    const { pose, lander } = this.descent;
    return { ...pose, fallSpeed: -lander.vy, flame: this.cockpit.controls.thrust ? 1 : 0 };
  }

  private showInstruments(seconds: number): void {
    const { lander } = this.descent;
    const { controls, isAutopilot } = this.cockpit;
    const advice = landingAdvice(lander, this.gravity);
    const hint = isAutopilot ? 'autopilot' : this.guide.choose(lander, controls, advice === 'brake', seconds);
    // An open card says everything that needs saying.
    const message = this.card ? null : hint;
    this.hud.update({ lander, advice, message, isAutopilot, screen: this.world.shipOnScreen });
  }

  /** Once the autopilot clearly has the ship under control, you may skip ahead. */
  private offerSkip(): void {
    if (!this.cockpit.isAutopilot || this.card || this.stageSeconds < LANDING.skipAfterSeconds) return;
    if (!isUnderControl(this.descent.lander, this.gravity)) return;
    this.card = openSkipHint(this.app.ui, () => this.stepOutside(), () => this.pause());
  }

  /* ---------- touching the ground ---------- */

  private touchDown(touchdown: Touchdown): void {
    const { lander } = this.descent;
    const { safe, fallSpeed, faults } = touchdown;
    this.sounds.touchDown(safe, fallSpeed);
    this.world.touchGround(lander.x, fallSpeed, !safe);
    this.app.pad.rumble(safe ? 0.3 : 0.9, safe ? 0.15 : 0.3);
    this.hud.setQuiet(true);
    this.closeCard();
    this.bounce = new Bounce(lander, this.gravity);
    this.enter(safe ? 'down' : 'bumped');
    if (safe) this.celebrate(touchdown);
    else this.explain(faults[0] ?? 'too-fast');
  }

  private celebrate(touchdown: Touchdown): void {
    const praise = praiseFor(touchdown, this.cockpit.isAutopilot);
    this.card = openDownBanner(this.app.ui, this.planet.name, praise, () => {
      if (this.stageSeconds > LANDING.savorSeconds) this.stepOutside();
    });
    this.time.delayedCall(LANDING.downSeconds * 1000, () => this.stepOutside());
  }

  private settle(seconds: number): void {
    this.descent.settle(seconds);
    this.world.draw(this.descent.lander, seconds);
  }

  private explain(fault: LandingFault): void {
    this.bumps++;
    this.world.blink();
    this.time.delayedCall(LANDING.bumpCardSeconds * 1000, () => {
      this.card = openBumpCard(this.app.ui, {
        fault,
        jokeNumber: this.bumps - 1,
        offerAutopilot: this.bumps >= LANDING.bumpsBeforeOffer,
        onRetry: () => this.tryAgain(false),
        onAutopilot: () => this.tryAgain(true),
        onEscape: () => this.pause(),
      });
    });
  }

  private hop(seconds: number): void {
    const { bounce } = this;
    if (!bounce) return;
    const hit = bounce.step(seconds);
    if (hit > 20) {
      this.world.touchGround(bounce.x, hit, false);
      this.sounds.hop(hit);
    }
    this.world.draw(bounce, seconds);
  }

  /* ---------- another try ---------- */

  private tryAgain(withHelp: boolean): void {
    this.closeCard();
    this.startDescent(withHelp);
    this.hud.setQuiet(false);
    this.enter('lifting');
  }

  /** Whoosh, back into the sky. No reload, and in less than half a second. */
  private lift(seconds: number): void {
    const { lander } = this.descent;
    const { reducedMotion } = this.app.settings.values;
    // With reduced motion the ship is simply back up there.
    const pose = liftPose(this.bounce ?? lander, lander, reducedMotion ? Infinity : this.stageSeconds);
    this.world.draw(pose, seconds, reducedMotion ? Infinity : 6);
    this.showInstruments(0);
    if (pose.isDone) this.enter('flying');
  }

  /* ---------- changing places ---------- */

  private enter(stage: Stage): void {
    this.stage = stage;
    this.stageSeconds = 0;
  }

  private closeCard(): void {
    this.card?.close();
    this.card = null;
  }

  /** Whoever has landed here before may step outside at once. */
  private get maySkip(): boolean {
    return wasLandedOn(this.planet, this.app.save);
  }

  private skip(): void {
    const isInTheAir = this.stage === 'flying' || this.stage === 'lifting';
    if (isInTheAir && this.maySkip) this.stepOutside();
  }

  /** The ship is safely down, or the autopilot is about to manage that. */
  private stepOutside(): void {
    this.app.save.finishStep(landingId(this.planet.id));
    const { x, y } = this.world.shipOnScreen;
    this.goTo(SCENES.surface, { planetId: this.planet.id }, { x, y: y - 60 });
  }

  private pause(reason?: 'away'): void {
    const { keys, settings, curtain } = this.app;
    // During a fade the next scene is already on its way. And leaving a tab is
    // reported twice at once, before Phaser has really paused.
    if (this.pauseMenu?.isOpen || curtain.isBusy) return;
    this.sounds.engineOff();
    keys.releaseAll();
    this.scene.pause();

    const before = settings.values.autoLand;
    this.pauseMenu = openPauseMenu(this.app, {
      doing: 'landing',
      ...(reason && { reason }),
      canSkip: wasLandedOn(this.planet, this.app.save),
      moves: { canSwim: this.planet.layout.sea !== undefined, canFly: this.planet.layout.sky !== undefined, hasJetpack: this.app.save.upgrades.has('jetpack') && !settings.values.calmMode },
      leaveLabel: 'Back to the star map',
      onLeave: () => this.goTo(SCENES.starMap, { cameFrom: this.planet.id } satisfies StarMapData),
      onSaveErased: () => this.goTo(SCENES.title),
      onResume: () => {
        this.scene.resume();
        const { autoLand } = settings.values;
        const isInTheAir = this.stage === 'flying' || this.stage === 'lifting';
        if (autoLand === before || !isInTheAir) return;
        this.closeCard();
        this.cockpit.changePilot(autoLand);
      },
    });
  }
}
