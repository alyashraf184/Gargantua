import Phaser from 'phaser';
import { ENERGY } from '../config/adventureTuning';
import { FLIGHT, FLIGHT_MOMENTS } from '../config/flightTuning';
import type { FlightPlan } from '../data/flight';
import { CRASHES, FROM_THE_START, FROM_THE_STONE, praiseFor } from '../data/flightMessages';
import { flightOf } from '../data/flights';
import { planetById } from '../data/planets';
import type { Planet } from '../data/types';
import { courseOf } from '../flight/courseOf';
import { openArrival, openCrashCard } from '../flight/flightCards';
import { FlightPicture } from '../flight/flightPicture';
import { FlightSounds } from '../flight/flightSounds';
import { FlightTags } from '../flight/flightTags';
import { FixedClock } from '../logic/fixedClock';
import { gearOf } from '../logic/adventure/gear';
import { closedWayAhead, flightPrompt, type PilotPractice } from '../logic/flight/flightPrompts';
import { FlightRun, type FlightEvent, type FlightHarm, type FlightKeys } from '../logic/flight/flightRun';
import { flightGoal, landingGoal } from '../logic/goal';
import { needsPilot } from '../logic/flight/needsPilot';
import {
  earnsFlightMedal,
  flightId,
  flightMedalId,
  flightShardId,
  flightShardsFound,
  wasFlown,
} from '../logic/flight/saved';
import { SoftStart } from '../logic/flight/softStart';
import { FlightHud } from '../ui/flightHud';
import { GoalBar } from '../ui/goalBar';
import { isNewLesson, openLesson } from '../ui/lessonCard';
import { openPauseMenu } from '../ui/pauseMenu';
import type { MenuHandle } from '../ui/uiLayer';
import { WorldLabels } from '../ui/worldLabels';
import { BaseScene, SCENES } from './baseScene';
import type { StarMapData } from './starMapScene';
import type { SurfaceData } from './surfaceScene';
import type { TravelData } from './travelScene';

type Moment =
  | 'flying'
  /** No plate left. The ship tumbles, and then it is brought back. */
  | 'crashed'
  /** The planet is right ahead. */
  | 'arrived';

/** Compared with the usual speed. */
const FEELS_FAST = 1.3;
/** The picture comes first, and then the words. */
const FIRST_LESSON_MS = 1100;

/** The way from the star map to a planet, through everything that floats out there. */
export class FlightScene extends BaseScene {
  /** Kept for as long as the game is open, so nothing is taught twice. */
  private readonly practice: PilotPractice = { steered: false, sped: false, usedPulse: false, usedReality: false };

  private planet!: Planet;
  private plan!: FlightPlan;
  private run!: FlightRun;
  private clock!: FixedClock;
  private softStart!: SoftStart;
  private picture!: FlightPicture;
  private sounds!: FlightSounds;
  private hud!: FlightHud;
  private goal!: GoalBar;
  private tags!: FlightTags;
  private labels!: WorldLabels;

  private moment: Moment = 'flying';
  /** Seconds since the current moment began. */
  private momentSeconds = 0;
  private crashes = 0;
  /** How often something hit the ship on the whole way. */
  private hits = 0;
  /** The card or banner that is listening to the keyboard, if there is one. */
  private card: MenuHandle | null = null;
  private pauseMenu: MenuHandle | null = null;

  constructor() {
    super(SCENES.flight);
  }

  create({ planetId }: SurfaceData): void {
    const { audio, save, settings } = this.app;
    const plan = flightOf(planetId);
    if (!plan) throw new Error(`There is no flight to "${planetId}".`);
    this.planet = planetById(planetId);
    this.plan = plan;
    this.crashes = 0;
    this.hits = 0;
    this.card = null;
    this.pauseMenu = null;
    this.enter('flying');

    const course = courseOf(plan);
    this.run = new FlightRun(course, {
      gear: gearOf(save.upgrades),
      shardsTaken: flightShardsFound(this.planet, save.shards),
    });
    this.clock = new FixedClock(FLIGHT.ticksPerSecond);
    this.softStart = new SoftStart();
    this.picture = new FlightPicture(this, this.planet, this.run, () => settings.values.reducedMotion);
    this.sounds = new FlightSounds(audio, this.run);
    this.tags = new FlightTags(this.planet);
    this.hud = new FlightHud(
      this.app,
      {
        goal: this.planet.name,
        plates: this.run.vitals.mostHearts,
        stones: course.beacons.map(({ x }) => (x - FLIGHT.startX) / course.length),
      },
      {
        onReality: () => this.toggleReality(),
        onPause: () => this.pause(),
        ...(wasFlown(this.planet, save.steps) && { onSkip: () => this.skip() }),
      },
    );
    this.goal = new GoalBar(this.app.ui, 'flight');
    this.goal.set(flightGoal(this.planet, save.steps));
    this.labels = new WorldLabels(this.app, [...this.hud.boxes, this.goal]);
    this.showShards();

    const pauseWhenAway = (): void => {
      if (!this.card) this.pause('away');
    };
    const { HIDDEN, BLUR } = Phaser.Core.Events;
    this.game.events.on(HIDDEN, pauseWhenAway).on(BLUR, pauseWhenAway);
    this.onEnd(() => {
      this.game.events.off(HIDDEN, pauseWhenAway).off(BLUR, pauseWhenAway);
      this.sounds.engineOff();
      audio.setRealityView(false);
      this.closeCard();
      this.labels.destroy();
      this.goal.destroy();
      this.hud.destroy();
    });
    this.reveal();
    // Somebody may have gone to another window while the rocks were being painted.
    if (!document.hasFocus()) pauseWhenAway();
    if (isNewLesson(this.app, 'flight')) this.time.delayedCall(FIRST_LESSON_MS, () => this.explain());
  }

  /** The very first flight. Nothing moves until you know how to steer. */
  private explain(): void {
    if (this.pauseMenu?.isOpen || this.card || this.app.curtain.isBusy) return;
    const { x, y } = this.picture.ship;
    this.sounds.rest(this.run);
    this.app.keys.releaseAll();
    this.scene.pause();
    this.pauseMenu = openLesson(this.app, 'flight', { x, y, radius: 80 }, undefined, () => {
      this.softStart.begin();
      this.scene.resume();
    });
  }

  override update(_time: number, delta: number): void {
    const { keys } = this.app;
    if (keys.takePress('pause')) return this.pause();
    const seconds = this.softStart.step(this.secondsOf(delta));
    this.momentSeconds += seconds;
    if (this.moment === 'flying') {
      this.fly(seconds);
      if (keys.takePress('reality')) this.toggleReality();
      if (keys.takePress('skip')) this.skip();
    }
    this.draw(seconds);
  }

  /* ---------- flying ---------- */

  private fly(seconds: number): void {
    const { run, clock, practice } = this;
    for (let ticks = clock.advance(seconds); ticks > 0; ticks--) run.tick(this.wishes(), clock.tick);
    // A rock can push the ship, too. That does not count.
    practice.steered ||= this.wantsUpOrDown && Math.abs(run.ship.vy) > FLIGHT.steerSpeed / 2;
    practice.sped ||= run.speed > run.course.speed * FEELS_FAST;
    for (const event of run.takeEvents()) this.react(event);
    if (this.moment === 'flying') this.sounds.fly(seconds, run);
  }

  private get wantsUpOrDown(): boolean {
    return this.run.dazedFor === 0 && this.app.keys.steer('thrust', 'down') !== 0;
  }

  private wishes(): FlightKeys {
    const { keys } = this.app;
    return {
      across: keys.steer('left', 'right'),
      upDown: keys.steer('thrust', 'down'),
      pulse: keys.takePress('pulse'),
      isHonest: this.picture.stage.isRealityOn,
    };
  }

  private react(event: FlightEvent): void {
    const { save } = this.app;
    this.picture.show(event);
    this.sounds.hear(event, this.run.course.beacons.length);
    switch (event.kind) {
      case 'hurt':
        this.app.pad.rumble(0.9, 0.24);
        this.hits++;
        break;
      case 'down':
        this.app.pad.rumble(1, 0.5);
        this.hits++;
        this.crash(event.by);
        break;
      case 'pulse':
        this.practice.usedPulse ||= event.broken.length > 0;
        break;
      case 'too-tired':
        this.hud.refuse();
        break;
      case 'energy-empty':
        if (this.picture.stage.isRealityOn) this.toggleReality();
        break;
      case 'shard':
        save.addShard(flightShardId(this.planet.id, event.index));
        this.showShards();
        break;
      case 'radio':
        this.hud.radio.say(event.text);
        break;
      case 'arrived':
        this.arrive();
        break;
      default:
    }
  }

  private draw(seconds: number): void {
    const { run, picture, hud, clock, moment } = this;
    const { vitals } = run;
    const { stage } = picture;
    picture.update(seconds, clock.blend * clock.tick);
    hud.setShip(vitals.hearts, vitals.energy / vitals.mostEnergy);
    hud.setWay(run.progress, run.beaconsPassed);
    // The first lesson waits until the ship has finished its first sentence.
    const isListening = !this.practice.steered && hud.radio.isShown();
    const canRead = moment === 'flying' && !isListening;
    hud.setPrompt(canRead ? flightPrompt(run, this.practice, stage.isRealityOn) : null);
    const isHonest = stage.isRealityOn && stage.realityAmount > 0.5;
    this.labels.update(isHonest ? this.tags.labels(run, picture) : [], picture.ship, seconds);
  }

  private showShards(): void {
    const { course, shardsTaken } = this.run;
    this.hud.setShards(shardsTaken.size, course.shards.length);
  }

  private toggleReality(): void {
    const { run, hud, picture } = this;
    const { stage } = picture;
    const { audio } = this.app;
    if (this.moment !== 'flying') return;
    if (!stage.isRealityOn && run.vitals.energy < ENERGY.realityStart) {
      audio.play('too-tired');
      hud.refuse();
      return;
    }
    if (stage.isRealityOn) run.leaveReality();
    this.practice.usedReality ||= closedWayAhead(run) === 'reality';
    stage.toggleReality();
    hud.setReality(stage.isRealityOn);
    audio.setRealityView(stage.isRealityOn);
    audio.play(stage.isRealityOn ? 'reality-on' : 'reality-off');
  }

  /* ---------- after a crash ---------- */

  private crash(by: FlightHarm): void {
    const { picture } = this;
    if (picture.stage.isRealityOn) this.toggleReality();
    this.enter('crashed');
    this.sounds.engineOff();
    const joke = CRASHES[by][this.crashes % CRASHES[by].length];
    this.crashes++;
    const news = this.run.beaconsPassed > 0 ? FROM_THE_STONE : FROM_THE_START;
    this.time.delayedCall(FLIGHT_MOMENTS.crashSeconds * 1000, () => {
      if (this.crashes < FLIGHT_MOMENTS.crashesBeforeOffer) {
        void this.goOn(`${news} ${joke}`);
        return;
      }
      this.card = openCrashCard(this.app.ui, {
        joke,
        news,
        onRetry: () => void this.goOn(),
        onAutopilot: () => this.callAutopilot(),
        onEscape: () => this.pause(),
      });
    });
  }

  /** Fade out, and go on from the last singing stone. */
  private async goOn(message?: string): Promise<void> {
    const { curtain, keys } = this.app;
    if (curtain.isBusy) return;
    this.closeCard();
    await curtain.close();
    this.run.restart();
    this.picture.restart();
    keys.releaseAll();
    this.enter('flying');
    // The radio is below the picture, so it hides no rocks.
    if (message) this.hud.radio.say(message);
    await curtain.open();
    // Somebody may have left while the picture was dark.
    if (!document.hasFocus()) this.pause();
  }

  /** It knows a long way around. Nobody has to fly the same way again after that. */
  private callAutopilot(): void {
    this.app.save.finishStep(flightId(this.planet.id));
    this.goTo(SCENES.travel, { planetId: this.planet.id, isShort: true } satisfies TravelData);
  }

  /* ---------- arriving ---------- */

  private arrive(): void {
    const { save, ui } = this.app;
    const { course, shardsTaken } = this.run;
    if (this.picture.stage.isRealityOn) this.toggleReality();
    this.enter('arrived');
    this.sounds.engineOff();
    save.finishStep(flightId(this.planet.id));
    const hasMedal = earnsFlightMedal(this.hits, shardsTaken.size);
    if (hasMedal) save.finishStep(flightMedalId(this.planet.id));
    this.hud.setQuiet(true);
    this.goal.set({ ...landingGoal(this.planet, save.steps), isSoft: true });
    const words = {
      planetName: this.planet.name,
      praise: praiseFor(this.hits),
      words: this.plan.arrival,
      found: shardsTaken.size,
      total: course.shards.length,
      hasMedal,
    };
    this.card = openArrival(ui, words, () => {
      if (this.momentSeconds > FLIGHT_MOMENTS.savorSeconds) this.land();
    });
    this.time.delayedCall(FLIGHT_MOMENTS.arrivalSeconds * 1000, () => this.land());
  }

  private land(): void {
    // The picture closes around the small ship in front of the planet, if it is there already.
    const around = this.moment === 'arrived' ? { ...this.picture.ship } : undefined;
    this.goTo(SCENES.landing, { planetId: this.planet.id }, around);
  }

  /** Somebody who has flown here before may go straight to the landing. */
  private skip(): void {
    if (this.moment === 'flying' && wasFlown(this.planet, this.app.save.steps)) this.land();
  }

  /* ---------- everything else ---------- */

  private enter(moment: Moment): void {
    this.moment = moment;
    this.momentSeconds = 0;
  }

  private closeCard(): void {
    this.card?.close();
    this.card = null;
  }

  private pause(reason?: 'away'): void {
    const { keys, settings, curtain } = this.app;
    // Leaving a tab is reported twice at once, before Phaser has really paused.
    if (this.pauseMenu?.isOpen || curtain.isBusy) return;
    this.sounds.rest(this.run);
    keys.releaseAll();
    this.scene.pause();
    this.pauseMenu = openPauseMenu(this.app, {
      doing: 'flight',
      ...(reason && { reason }),
      canSkip: wasFlown(this.planet, this.app.save.steps),
      leaveLabel: 'Back to the star map',
      onLeave: () => this.goTo(SCENES.starMap, { cameFrom: this.planet.id } satisfies StarMapData),
      onSaveErased: () => this.goTo(SCENES.title),
      onResume: () => {
        // Somebody who switches on the autopilot or calm mode does not want to steer any more.
        const { id } = this.planet;
        if (!needsPilot(id, settings.values)) this.goTo(SCENES.travel, { planetId: id, isShort: true } satisfies TravelData);
        else {
          this.softStart.begin();
          this.scene.resume();
        }
      },
    });
  }
}
