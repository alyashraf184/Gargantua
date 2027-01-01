import Phaser from 'phaser';
import { WIND } from '../config/adventureTuning';
import { ARRIVAL, CAMERA, COMFORT, DISCOVERY, GLIDE, LAST_MOMENT_SECONDS, MOVE, REALITY, SHIP, SWIM, TEA, VIEW } from '../config/tuning';
import { adventureOf } from '../data/adventures';
import { PLANETS, planetById } from '../data/planets';
import { lessonId, LESSONS, type LessonId } from '../data/lessons';
import { scarfOf } from '../data/scarves';
import { MESSAGES, messageOf } from '../data/story';
import type { Hazard, ScanTarget } from '../data/types';
import { suitWith } from '../art/astronaut';
import type { HandsOn } from '../data/adventure';
import type { ArtKit, Handling, Moment, WorldArt } from '../art/kit';
import { Pictures } from '../art/pictures';
import { CREATE_WORLD } from '../art/worlds';
import { LightPathArt } from '../art/lightPathArt';
import { buildTerrain } from '../logic/adventure/adventureRun';
import type { Harm } from '../logic/adventure/events';
import { enduranceIn } from '../logic/adventure/gear';
import { learnFrom } from '../logic/adventure/learning';
import { placeAt, type Place } from '../logic/comfort';
import { jumpHeight } from '../logic/gravity';
import { Teacher, wallAhead } from '../logic/lessons';
import { moodOf } from '../logic/mood';
import { isAtStep, targetY } from '../logic/nearby';
import { countAllFound, countFound, isPlanetComplete } from '../logic/progress';
import { calmGoal, lightsOn, listen, type Goal } from '../logic/goal';
import { MessageQueue } from '../logic/messageQueue';
import { chooseHint, type Practice, type Situation } from '../logic/prompts';
import { PromptPacer } from '../logic/promptPacer';
import { gustAt } from '../logic/wind';
import { bonusPages } from '../space/bonusPage';
import { limaPages } from '../space/limaPage';
import { CameraRig } from '../surface/cameraRig';
import { Explorer } from '../surface/explorer';
import { ExplorerView, type Doing, type FigureNews } from '../surface/explorerView';
import { honestLabels, hushFor } from '../surface/honestLabels';
import { InnerLife } from '../surface/innerLife';
import { LimaCall } from '../surface/limaCall';
import { NOWHERE, pointTo } from '../surface/pointing';
import { ParkedShip } from '../surface/parkedShip';
import { Quest } from '../surface/quest';
import { Scanning } from '../surface/scanning';
import { Singers } from '../surface/singers';
import { SkyWatch, type Below } from '../surface/skyWatch';
import { Stage } from '../surface/stage';
import { FarView } from '../surface/farView';
import { PhotoMode } from '../surface/photoMode';
import { hideRestHint, showRestHint } from '../ui/restHint';
import { Suit } from '../surface/suit';
import { NO_KEYS, TeaTime } from '../surface/teaTime';
import { Surroundings } from '../surface/surroundings';
import { DiscoveryBanner } from '../ui/discovery';
import { openLesson } from '../ui/lessonCard';
import { openLogbook } from '../ui/logbook';
import { openPauseMenu, type PauseActions } from '../ui/pauseMenu';
import { showPlanetTitle } from '../ui/planetTitle';
import { openScanCard } from '../ui/scanCard';
import { SurfaceHud } from '../ui/surfaceHud';
import { hideToast, showToast } from '../ui/toast';
import type { Pointer } from '../ui/goalArrow';
import type { MenuHandle } from '../ui/uiLayer';
import { unfoldFrom } from '../ui/window';
import { WorldLabels } from '../ui/worldLabels';
import { onScreen } from '../view';
import { BaseScene, SCENES } from './baseScene';
import type { StarMapData } from './starMapScene';

export interface SurfaceData {
  planetId: string;
  /** Where to begin, if not next to the ship. */
  startX?: number;
  startY?: number;
  /** True to play a finished mission once more. */
  again?: boolean;
}

/** Stars for a finished mission, and for a new discovery. */
const MANY_SPARKS = 24;
/** A landing this heavy scares small animals, up to this many pixels away. */
const HEAVY = { from: 0.55, reach: 230 };
/** Whoever sits down to enjoy the view learns about the photo mode, but only this often. */
const REST_HINTS = 2;
let restHints = 0;
/** They feel a pulse even farther away than it can reach. */
const PULSE_FRIGHT = 170;
const FEW_SPARKS = 9;

/** What the ship says after it had to bring you back. */
const WHAT_HAPPENED: Readonly<Record<Harm, string>> = {
  wishling: 'That was a very prickly hug.',
  moth: 'The moth really loved your light.',
  skater: 'That skater had a lot of speed.',
  leaper: 'That one jumped higher than you thought.',
  tumbler: 'That tumbler had the wind on its side.',
  lantern: 'That jelly had a sting in its light.',
  eel: 'That eel was quicker than you.',
  parasol: 'That giant did not see you.',
  guardian: 'That was a lot of guardian for one day.',
  lava: 'Lava is not a good place to swim.',
  flare: 'That flare was too bright.',
  rock: 'That rock came down hard.',
  bomb: 'A lava bomb! They always land inside the mark.',
  weather: 'The suit could not take any more.',
  time: 'The flare was faster this time.',
  frost: 'The ice was faster this time.',
  ash: 'The ash was faster this time.',
  glass: 'So much glass, and no broom.',
  squall: 'The storm was faster this time.',
};

/** Why the ship has to pick up somebody who is not in any danger. */
const WORN_OUT: Readonly<Record<Hazard['kind'], string>> = {
  heat: 'That got too hot',
  cold: 'That got too cold',
  air: 'That was the last bit of air',
};
const NOTHING_YET: Readonly<Practice> = {
  walked: false,
  jumped: false,
  usedReality: false,
  usedPulse: false,
  usedJetpack: false,
  rodeGust: false,
  rodeRisingAir: false,
  dived: false,
  leaped: false,
  glided: false,
  steppedIntoDream: false,
  tookShard: false,
  tookItem: false,
  scanned: false,
  hadTea: false,
  floated: false,
};
/** Below this level of the suit, somebody explains what the new bar means. */
const UNEASY_BELOW = 0.72;
/** What the key of a lesson does in the game. */
const LESSON_KEYS: Readonly<Partial<Record<LessonId, 'reality' | 'pulse'>>> = Object.fromEntries(
  Object.entries(LESSONS).flatMap(([id, lesson]) => ('press' in lesson ? [[id, lesson.press.key === 'R' ? 'reality' : 'pulse']] : [])),
);
/** The edges of the picture begin to glow below this level of the suit. */
const GLOWS_BELOW = 0.6;
/** With one heart left, they glow a little all the time. */
const LAST_HEART_GLOWS = 0.55;
/** For the few messages that everybody should see. */
const NOTICE_SECONDS = 5;
/** A deep breath can be heard if the tank was emptier than this. */
const DEEP_BREATH_BELOW = 0.8;

/** Walking around on a planet. The parts do the work, this file connects them. */
export class SurfaceScene extends BaseScene {
  private kit!: ArtKit;
  private world!: WorldArt;
  private surroundings!: Surroundings;
  private photo: PhotoMode | undefined;
  /** The photo hint was already there in this break. */
  private hasHinted = false;
  /** Something sudden that all animals notice in the next picture. */
  private fright: Moment['fright'];
  private ship!: ParkedShip;
  private explorer!: Explorer;
  private figure!: ExplorerView;
  private rig!: CameraRig;
  private scanning!: Scanning;
  private suit!: Suit;
  private hud!: SurfaceHud;
  private labels!: WorldLabels;
  private inner!: InnerLife;
  private singers!: Singers;
  private tea!: TeaTime;
  private lima!: LimaCall;
  /** Only on planets whose sky has big moments. */
  private sky: SkyWatch | undefined;
  /** Danger and missions. Undefined in calm mode. */
  private quest: Quest | undefined;
  private isCalm = false;
  private again = false;
  /** Seconds since the player arrived. */
  private elapsed = 0;
  /** True while the player is brought back to a safe place. */
  private isReturning = false;
  /** True once the player is on board and the ship takes off. */
  private isLeaving = false;
  /** Where the explorer is on the screen. */
  private hero = { x: VIEW.width / 2, y: VIEW.height / 2 };
  /** Kept between planets, so nothing is taught twice. */
  private practice: Practice = NOTHING_YET;
  private pacer = new PromptPacer();
  private discovery!: DiscoveryBanner;
  /** Explains every new thing once. */
  private teacher!: Teacher;
  /** Everything that wants to say something waits here for its turn. */
  private messages = new MessageQueue();
  /** The newest find, for the key that opens its card. */
  private lastFind: ScanTarget | undefined;
  /** True while the boxes on the screen are hidden. */
  private isQuiet = false;
  /** Seconds until the big name of the planet is gone. */
  private titleSeconds = 0;
  private hasWarnedAboutSaving = false;
  /** Only on planets with golden paths. */
  private paths: LightPathArt | undefined;
  /** Seconds since the last switch to Reality View, or back. */
  private sinceSwitch = Infinity;
  /** The key was pressed again before the picture was ready for it. */
  private wantsSwitch = false;
  /** A window was open in the last frame. */
  /** The logbook is open, and the explorer holds it, too. */
  private isBookOpen = false;
  private wasWaiting = false;

  constructor() {
    super(SCENES.surface);
  }

  create({ planetId, startX, startY, again = false }: SurfaceData): void {
    const { audio, save, settings } = this.app;
    const planet = planetById(planetId);
    const isStill = (): boolean => settings.values.reducedMotion;
    this.isCalm = settings.values.calmMode;
    const adventure = this.isCalm ? undefined : adventureOf(planetId);
    this.kit = {
      scene: this,
      stage: new Stage(this, isStill),
      pictures: new Pictures(this),
      planet,
      adventure,
      terrain: buildTerrain(planet.layout, adventure),
      isStill,
    };
    this.elapsed = 0;
    this.again = again;
    this.isReturning = false;
    this.isLeaving = false;
    // A new game is played by somebody who has not learned anything yet.
    if (save.scans.size === 0 || this.practice === NOTHING_YET) {
      this.practice = { ...NOTHING_YET };
      this.pacer = new PromptPacer();
    }
    // Some things are remembered for longer than one evening.
    this.practice.scanned ||= save.scans.size > 0;
    this.practice.tookShard ||= save.shards.size > 0;
    this.practice.hadTea ||= [...save.steps].some((step) => step.endsWith('/tea'));
    this.teacher = new Teacher((id) => save.steps.has(lessonId(id)));
    // Somebody who only changed a setting has seen the arrival already.
    const isArriving = startX === undefined;
    this.messages = new MessageQueue();
    this.lastFind = undefined;
    this.titleSeconds = isArriving ? ARRIVAL.nameSeconds : 0;
    this.isQuiet = false;
    this.hasWarnedAboutSaving = false;
    this.sinceSwitch = Infinity;
    this.wantsSwitch = false;
    this.wasWaiting = false;

    this.world = CREATE_WORLD[planet.terrain](this.kit);
    this.surroundings = new Surroundings(this.kit, audio);
    this.fright = undefined;
    this.ship = new ParkedShip(this.kit, this.world, () => audio.play('radio', { nearness: 0.35 }));
    this.scanning = new Scanning(this.kit, this.world, audio, isArriving);
    const actions = {
      onLogbook: () => this.showLogbook(),
      onReality: () => this.askForReality(),
      onPause: () => this.showPause(),
    };
    this.hud = new SurfaceHud(this.app, planet, actions, isArriving);
    this.discovery = new DiscoveryBanner(this.app);
    this.hud.setScans(countFound(planet, this.app.save.scans), planet.targets.length);
    this.lima = new LimaCall(this.app, this.messages);
    this.quest = adventure && new Quest(this.kit, adventure, this.world, this.hud, this.app, again, this.messages, this.lima);
    this.explorer = new Explorer(planet, this.kit.terrain, this.quest?.run);
    if (startX !== undefined) this.explorer.returnTo(startX, startY);
    const { rides } = this.explorer;
    this.paths = rides.curves.length > 0 ? new LightPathArt(this.kit, rides) : undefined;
    this.figure = new ExplorerView(this.kit, this.explorer, suitWith(scarfOf(settings.values.scarf, save.upgrades)));
    this.rig = new CameraRig(this.kit.stage.cameras, planet.layout, this.explorer.walker);
    new FarView(this, this.rig);
    const { hazard } = planet;
    const endurance = this.quest && adventure && enduranceIn(adventure, hazard.kind, this.quest.run.gear);
    this.suit = new Suit(hazard, () => audio.play('suit-warning'), endurance);
    this.labels = new WorldLabels(this.app, [...this.hud.boxes, this.discovery, ...this.lima.boxes, ...(this.quest?.boxes ?? [])]);
    this.inner = new InnerLife(this.app, planet, this.messages);
    this.singers = new Singers(this.kit, this.world, this.app, (text) => this.inner.think(text));
    this.tea = new TeaTime(
      this.kit,
      this.app,
      (text) => this.inner.think(text, true),
      () => this.quest?.run.vitals.mend(),
      () => this.quest?.sparkle(this.explorer.walker, FEW_SPARKS),
    );
    const hideTitle = isArriving ? showPlanetTitle(this.app, planet) : undefined;
    const { grandSky } = planet;
    this.sky =
      grandSky &&
      new SkyWatch(this.kit, grandSky, this.world, this.rig, this.app, this.quest?.run, (text) => this.inner.think(text), isArriving);
    if (isArriving && !isStill()) {
      this.rig.arriveFrom(ARRIVAL.height, ARRIVAL.seconds);
      this.figure.climbOut(planet.layout.shipX, ARRIVAL.seconds - ARRIVAL.hatchBefore);
      this.time.delayedCall((ARRIVAL.seconds - ARRIVAL.hatchBefore) * 1000, () => audio.play('hatch'));
    }

    this.tellMusic();
    audio.setAmbience(planet.terrain);
    this.onEnd(() => {
      this.scanning.silence();
      audio.setLoop('glide', 0);
      audio.setRealityView(false);
      audio.setUnderWater(false);
      // Calm mode builds the same planet again, so its music goes on. The tea does not.
      audio.setTea(false);
      this.quest?.destroy();
      this.hud.destroy();
      this.labels.destroy();
      this.inner.destroy();
      this.lima.destroy();
      this.discovery.destroy();
      hideRestHint();
      hideTitle?.();
    });
    this.pauseWhenAway();
    // After the landing, the picture begins high up in the sky, and not at the explorer.
    this.hero = { x: VIEW.width / 2, y: VIEW.height * 0.46 };
    this.reveal(this.hero);
  }

  /** Nothing should happen to somebody who has clicked on another window. */
  private pauseWhenAway(): void {
    const pause = (): void => {
      if (!this.app.ui.isMenuOpen && !this.app.curtain.isBusy) this.showPause('away');
    };
    const { HIDDEN, BLUR } = Phaser.Core.Events;
    this.game.events.on(HIDDEN, pause).on(BLUR, pause);
    this.onEnd(() => this.game.events.off(HIDDEN, pause).off(BLUR, pause));
  }

  override update(_time: number, delta: number): void {
    const seconds = this.secondsOf(delta);
    const isWaiting = this.app.ui.isMenuOpen || this.isAway;
    if (!isWaiting) this.followCalmMode();
    // Whoever has just read something first has to find themselves again.
    if (this.wasWaiting && !isWaiting) this.quest?.run.resume();
    this.wasWaiting = isWaiting;
    this.inner.update(seconds, isWaiting || this.tea.isOn || this.isBusy());
    this.hideBoxes();
    this.hintAtPhotos();
    const did = isWaiting ? undefined : this.play(seconds);
    if (isWaiting && !this.isAway) this.figure.wait(seconds, this.isBookOpen);
    if (!isWaiting) this.teach(seconds);
    this.tellMusic();
    this.draw(seconds, did, isWaiting);
  }

  /** Is there something here that nobody has explained yet? Then the world stands still for a moment. */
  private teach(seconds: number): void {
    const { quest, explorer, messages, practice, rig } = this;
    if (this.isAway || this.isListening || this.app.ui.isMenuOpen) return;
    const isBusy = messages.isShowing || this.titleSeconds > 0 || this.tea.isOn || this.scanning.progress > 0;
    const mayDisturb = practice.walked && !isBusy && !(this.sky?.isHushed ?? false);
    const { kind } = this.kit.planet.hazard;
    const isUneasy = this.suit.place === 'harsh' && this.suit.level < UNEASY_BELOW;
    const lesson = this.teacher.next(
      seconds,
      {
        walker: explorer.walker,
        terrain: this.kit.terrain,
        run: quest?.run,
        isHonest: this.kit.stage.isRealityOn,
        isSwimming: explorer.isSwimming,
        isFlying: explorer.isFlying,
        weather: isUneasy ? kind : undefined,
        shimmers: this.lightHere === 'shimmers',
        hasBeenHurt: quest?.wasHurt ?? false,
        isTired: quest?.isTired ?? false,
        hasWokenStone: quest?.hasWokenStone ?? false,
      },
      mayDisturb,
    );
    if (!lesson) return;
    const { at = { x: explorer.walker.x, y: explorer.walker.y - 24 }, radius = 90 } = lesson;
    const { scrollX, scrollY, wide: back } = rig;
    const spot = onScreen({ scrollX, scrollY, back }, at.x, at.y);
    const inPicture = {
      x: Phaser.Math.Clamp(spot.x, 90, VIEW.width - 90),
      y: Phaser.Math.Clamp(spot.y, 90, VIEW.height - 90),
      radius: radius / (1 + back),
    };
    openLesson(this.app, lesson.id, inPicture, () => this.app.keys.press(LESSON_KEYS[lesson.id] ?? 'skip'));
  }

  /** While somebody sits and looks, or while a planet crosses the star, the picture belongs to the sky. */
  private hideBoxes(): void {
    const { nearby } = this.scanning;
    // Whoever wants to use something, or needs energy for Reality View, has to see the boxes.
    const isFree = (!nearby || nearby.kind === 'ship') && !this.kit.stage.isRealityOn && !this.app.ui.isMenuOpen;
    const isQuiet = this.inner.isResting || this.tea.isOn || (isFree && (this.sky?.isHushed ?? false));
    if (isQuiet === this.isQuiet) return;
    this.isQuiet = isQuiet;
    this.hud.setQuiet(isQuiet);
  }

  /** Only while it is completely quiet, and only once in every break. */
  private hintAtPhotos(): void {
    // Nobody has ever had a better reason for a photo than two cushions and a red sun.
    const isResting = this.inner.isResting || this.tea.calm > 0.98;
    if (!isResting) this.hasHinted = false;
    if (!isResting || this.isListening || !this.messages.isEmpty) return hideRestHint();
    if (this.hasHinted || restHints >= REST_HINTS) return;
    this.hasHinted = true;
    restHints++;
    showRestHint(this.app);
  }

  /**
   * Nobody sits down in the middle of something, or where it is not safe. And
   * somebody who has never walked still needs to read how that works. In
   * Reality View there is a lot to read, too.
   */
  private isBusy(): boolean {
    const { walker } = this.explorer;
    const isMoving = walker.vx !== 0 || walker.standingOn === null;
    const isReading = !this.practice.walked || this.kit.stage.isRealityOn;
    const isUneasy = this.suit.place === 'harsh' || (this.quest?.isAlarmed ?? false);
    return !this.app.keys.isIdle || isMoving || isReading || isUneasy;
  }

  /** Danger can be switched on and off at any time. Then the planet is built anew. */
  private followCalmMode(): void {
    const { planet } = this.kit;
    if (this.app.settings.values.calmMode === this.isCalm || !adventureOf(planet.id)) return;
    const { x, y, standingOn } = this.explorer.walker;
    if (standingOn === null && !this.explorer.isSwimming && !this.explorer.isFlying) return;
    const data: SurfaceData = { planetId: planet.id, startX: x, startY: y, again: this.again };
    this.goTo(SCENES.surface, data);
  }

  /** The wind in this moment. It rests while the player wants less motion. */
  private get gust(): number {
    if (this.kit.isStill() || this.kit.planet.isAirless) return 0;
    return Math.max(gustAt(this.elapsed), this.quest?.run.winds.stormStrength ?? 0);
  }

  /** The same for the explorer, who may stand in a stronger wind than everything else. */
  private gustOnExplorer(): number {
    const { x, y } = this.explorer.walker;
    const wind = this.quest?.run.winds.at(x, y) ?? 0;
    if (wind === 0 || this.kit.isStill()) return this.gust;
    return Math.max(-1, Math.min(1, wind / WIND.strong));
  }

  /** Everything the player does. @returns what the boots or the arms just did. */
  private play(seconds: number): FigureNews {
    const { keys, audio } = this.app;
    const { explorer, scanning, practice, quest } = this;
    const { walker } = explorer;

    const { tea } = this;
    if (quest) {
      quest.run.isTimeStill = this.isBusyWithHands;
      quest.run.isReading = this.messages.isWorthReading;
    }
    // While you sit, the world goes on. Only your hands are busy.
    const news = explorer.update(seconds, tea.isOn ? NO_KEYS : keys, this.kit.stage.isRealityOn);
    const did = this.figure.update(seconds, news, {
      isScanning: scanning.progress > 0 && (this.handling ?? 'read') === 'read',
      ...this.busyHands,
      rest: this.inner.calm,
      tea: tea.isOn ? tea.calm : 0,
      gust: this.gustOnExplorer(),
      isBlinking: quest?.run.vitals.isShaken,
      isRiding: quest?.run.toys.isRiding || explorer.isGliding,
      isHanging: quest?.run.toys.isFloating,
    });
    if (news.hasBoarded) {
      audio.play('gate', { strength: 0.7 });
      practice.glided = true;
    }
    if (news.splash > 0) {
      const strength = Math.min(1, news.splash / MOVE.takeoffSpeed);
      audio.play('splash', { strength });
      this.world.water?.splash(walker.x, strength);
    } else if (news.jumped) {
      audio.play('jump');
      this.world.puffs.burst(walker.x, walker.y, 0.25);
    }
    if (news.landingSpeed > MOVE.softLanding) {
      const strength = Math.min(1, news.landingSpeed / MOVE.takeoffSpeed);
      audio.play('land', { strength });
      this.world.puffs.burst(walker.x, walker.y, strength);
      if (!this.kit.isStill()) this.rig.bump(strength);
      this.app.pad.rumble(strength * 0.5, 0.1);
      if (strength > HEAVY.from) this.fright = { x: walker.x, y: walker.y, reach: HEAVY.reach * strength };
    } else if (did) {
      audio.play(did);
    }
    practice.walked ||= walker.vx !== 0;
    practice.jumped ||= news.jumped;
    practice.dived ||= (explorer.isSwimming || explorer.isFlying) && keys.isDown('down');
    practice.leaped ||= news.jumped && news.splash > 0;
    practice.hadTea ||= tea.isOn;
    practice.floated ||= quest?.run.toys.isFloating ?? false;
    practice.tookShard ||= quest?.hasTaken === 'shard';
    practice.tookItem ||= quest?.hasTaken === 'item';
    // Under a sky like that, nobody thinks about tea.
    const isBusy = quest?.isAlarmed || quest?.run.isEscaping || this.sky?.isOn || quest?.isTalking;
    // While there is something new to scan, a thought would only wait, and then be lost.
    const isCurious = scanning.nearby?.kind === 'target' && !this.app.save.scans.has(scanning.nearby.target.id);
    if (!isBusy && !tea.isOn && !isCurious && this.messages.isEmpty) this.inner.wander(seconds, walker);
    tea.update(seconds, keys);
    if (quest) quest.isAtTea = tea.isOn;
    if (tea.isOn) this.suit.refill();
    this.singers.listen(walker);

    this.sky?.update(seconds, this.below);
    const danger = quest?.react(seconds, walker);
    if (danger?.hasPulsed) {
      this.app.pad.rumble(0.35, 0.14);
      this.figure.gestureWith('send');
    } else if (danger?.touched) this.figure.gestureWith(danger.touched);
    if (danger?.isHurt) {
      this.app.pad.rumble(1, 0.28);
      scanning.interrupt();
      this.figure.flinch();
    }
    if (danger?.hasPulsed && quest) this.fright = { x: walker.x, y: walker.y, reach: quest.run.gear.pulse.reach + PULSE_FRIGHT };
    if (danger?.sky) this.sky?.answer(danger.sky);
    if (danger?.isWon) {
      this.figure.cheer();
      this.quest?.sparkle(this.explorer.walker, MANY_SPARKS);
    }
    if (danger && !this.kit.isStill()) this.rig.bump(danger.isHurt ? 0.8 : danger.shaking);
    if (quest) learnFrom(quest.run, walker, this.kit.stage.isRealityOn, practice);
    if (danger?.down) {
      void this.fallAsleep(danger.down);
      return did;
    }
    if (danger?.isEnergyEmpty && this.kit.stage.isRealityOn) this.toggleReality();

    const machine = quest?.run.mission.machineAt(walker.x, walker.y);
    const mayBoard = !this.isListening;
    const maySit = !tea.isOn && walker.standingOn !== null && (quest?.maySit ?? !this.isListening);
    const isHolding = keys.isDown('scan') && !tea.isOn;
    const finished = scanning.act(seconds, walker, isHolding, machine, this.app.save.scans, mayBoard, maySit);
    const { place, level } = this.suit;
    const isWornOut = this.suit.update(seconds, this.placeHere);
    if (this.kit.planet.hazard.kind === 'air') {
      const isAirBack = place === 'harsh' && this.suit.place === 'safe';
      if (isAirBack && level < DEEP_BREATH_BELOW) audio.play('breath');
      audio.setUnderWater(this.isHeadUnderWater);
    }
    if (quest) {
      quest.run.comfort = this.suit.level;
      quest.isUncomfortable = this.weather !== undefined;
    }
    if (finished?.kind === 'target') this.finishScan(finished.target);
    else if (finished?.kind === 'machine') quest?.run.useMachine(finished.machine.item);
    else if (finished?.kind === 'ship') this.board();
    else if (finished?.kind === 'camp') tea.begin(explorer);
    else if (isWornOut && !quest) void this.returnToShip();
    else if (keys.takePress('reality') || this.wantsSwitch) this.askForReality();
    else if (keys.takePress('logbook')) this.readMore();
    else if (keys.takePress('pause')) this.showPause();
    else if (keys.takePress('photo')) this.openPhotoMode();
    else if (keys.takePress('skip')) this.goOn();
    return did;
  }

  /** What the hands do with a machine or a mirror right now. Anything else is read with the scanner. */
  private get handling(): HandsOn | undefined {
    const { nearby, progress } = this.scanning;
    return progress > 0 && nearby?.kind === 'machine' ? (nearby.machine.hands ?? 'repair') : undefined;
  }

  /** The same for the figure. */
  private get busyHands(): Partial<Doing> {
    const { nearby, progress } = this.scanning;
    if (progress === 0) return {};
    const looksAt = nearby?.kind === 'machine' ? nearby.machine.at.x : nearby?.kind === 'target' ? nearby.target.x : undefined;
    return { isWorking: this.handling === 'repair', isPushing: this.handling === 'pull', looksAt };
  }

  /** And for everything that is drawn around them. */
  private handsFor(did: FigureNews): Handling | undefined {
    const { nearby, progress } = this.scanning;
    if (!this.isBusyWithHands) return undefined;
    const item = nearby?.kind === 'machine' ? nearby.machine.item : undefined;
    return { does: this.handling ?? 'read', progress, item, hasHit: did === 'tap' };
  }

  /** You read something, or you repair something. The world holds its breath for that long. */
  private get isBusyWithHands(): boolean {
    const { nearby, progress } = this.scanning;
    return progress > 0 && nearby !== undefined && nearby.kind !== 'ship' && nearby.kind !== 'camp';
  }

  /** What the sky has to know before it begins something big. */
  private get below(): Below {
    const { quest, explorer, practice, messages, kit } = this;
    const isAlarmed = quest?.isAlarmed ?? false;
    // A message that still waits for its turn holds nobody back. It could wait for a long time.
    const isTalking = messages.isShowing || this.titleSeconds > 0 || quest?.isCelebrating === true;
    const isQuiet = practice.walked && !isAlarmed && !isTalking && !kit.stage.isRealityOn && !this.isAway;
    return { walker: explorer.walker, isAlarmed, isQuiet, isGliding: explorer.isGliding };
  }

  /** True while a mission is celebrated, and while Lima talks. */
  private get isListening(): boolean {
    return this.quest?.isTalking ?? this.lima.isOn;
  }

  /** What the suit feels where the explorer is right now. While Lima talks, nobody freezes. */
  private get placeHere(): Place {
    if (this.isListening || this.tea.isOn || this.isBusyWithHands) return 'safe';
    const { x, y } = this.explorer.walker;
    const { quest, kit } = this;
    return quest ? quest.run.placeAt(x, y) : placeAt(kit.planet.layout, x, y, kit.stage.isRealityOn);
  }

  private get isHeadUnderWater(): boolean {
    const { sea } = this.kit.terrain;
    return sea !== undefined && this.explorer.walker.y - SWIM.helmet > sea;
  }

  /** Everything that moves by itself, also while a window is open. */
  private draw(seconds: number, did: FigureNews, isWaiting: boolean): void {
    const { rig, scanning, explorer, gust } = this;
    const { planet, stage } = this.kit;
    const { drawX: x, drawY: y, walker } = explorer;
    this.elapsed += seconds;
    this.sinceSwitch += seconds;

    this.sky?.stepBack(seconds, this.below);
    // Up close, the name tags of Reality View would not fit the picture.
    rig.setCalm(Math.max(this.inner.calm, this.tea.calm * TEA.closer) * (1 - stage.realityAmount));
    // Whoever is up in the air for longer has to see where to land.
    const isPlaying = (this.quest?.run.toys.chain ?? 0) > 0;
    const isUpThere = explorer.isSwimming || explorer.isFlying || explorer.isGliding || isPlaying;
    const below = isUpThere ? CAMERA.belowSwimmer : 0;
    rig.follow({ x, y: y + below }, Math.abs(walker.vx) > 20 ? walker.facing : 0, walker.vy, seconds);
    this.photo?.update(seconds);
    const { scrollX, scrollY, wide: back } = rig;
    const moment: Moment = {
      seconds,
      time: this.elapsed,
      scrollX,
      scrollY,
      back,
      dusk: this.sky?.dusk ?? 0,
      along: scrollX / (planet.layout.width - VIEW.width),
      gust,
      explorer: { x, y, stepped: did === 'step', vx: isWaiting ? 0 : walker.vx, vy: isWaiting ? 0 : walker.vy, facing: this.figure.facing, isAtTea: this.tea.isOn },
      hands: isWaiting ? undefined : this.handsFor(did),
      fright: this.fright,
      isTense: this.quest?.run.guardian?.isAwake === true,
    };
    this.fright = undefined;
    const { scans } = this.app.save;
    const isComplete = isPlanetComplete(planet, scans);
    this.singers.update(seconds, moment.dusk);
    this.world.update(moment);
    this.surroundings.update(moment);
    this.sky?.draw(moment);
    this.paths?.update(moment);
    this.app.audio.setWind(gust);
    if (this.paths) this.app.audio.setLoop('glide', isWaiting ? 0 : this.glideLevel);
    this.ship.update(seconds, x);
    this.tea.draw(moment);
    this.quest?.draw(moment, isWaiting);
    scanning.draw(moment, (id) => this.hasSign(id, isComplete), isWaiting);
    const middle = onScreen(moment, x, y - 30);
    this.hero = middle;
    stage.update(seconds, middle);

    this.hud.setComfort(this.suit.level, this.suit.place);
    this.lima.update(isWaiting ? 0 : seconds, stage.isRealityOn);
    // The name of the planet comes first. After that, there is always a goal.
    if (this.titleSeconds === 0) this.hud.setGoal(this.goal, this.wayFor(moment));
    this.showFeelings();
    this.talk(isWaiting ? 0 : seconds, isComplete);
    const isHonest = stage.isRealityOn && stage.realityAmount > 0.6 && !this.isLeaving;
    const spotOf = (target: ScanTarget) => scanning.spotOf(target.id, moment);
    const inView = planet.targets.map(spotOf).filter((it) => it !== undefined);
    this.hud.makeWayFor([middle, ...inView]);
    const isFound = (target: ScanTarget): boolean => scans.has(target.id);
    const { curves, place } = explorer.rides;
    const labels = isHonest
      ? [
          ...honestLabels(this.kit, moment, spotOf, isFound, this.world.volcano, curves.map(({ path }) => path)),
          ...(this.quest?.labels(moment) ?? []),
          ...(this.sky?.labels() ?? []),
        ]
      : [];
    this.labels.update(place ? hushFor(place.curve.path, labels) : labels, middle, isWaiting ? 0 : seconds);
  }

  /** Signs float above everything that is still new, and above the ship when nothing is. */
  private hasSign(id: string, isComplete: boolean): boolean {
    if (id === 'ship') return isComplete && !this.isLeaving;
    return id === 'camp' ? this.tea.isNew && !this.tea.isOn : !this.app.save.scans.has(id);
  }

  /** The air around somebody who is carried by light, in a few steps. */
  private get glideLevel(): number {
    const speed = Math.abs(this.explorer.rides.place?.speed ?? 0);
    return Math.round(Math.min(1, speed / GLIDE.speed) * 5) / 5;
  }

  /** What to do right now. */
  private get goal(): Goal {
    if (this.quest) return this.quest.goalFrom(this.explorer.walker);
    return this.lima.isOn ? listen(this.app.save.steps) : calmGoal(this.kit.planet, this.app.save);
  }

  /** Where that is. In calm mode, it is the closest thing that nobody has scanned yet. */
  private wayFor(moment: Moment): Pointer {
    if (this.isLeaving) return NOWHERE;
    if (this.quest) return this.quest.wayFor(moment);
    const { planet, terrain } = this.kit;
    const { x } = this.explorer.walker;
    if (this.lima.isOn) return NOWHERE;
    const { shipX } = planet.layout;
    const wayTo = (target: ScanTarget): number => Math.abs(target.x - x);
    const next = planet.targets
      .filter(({ id }) => !this.app.save.scans.has(id))
      .sort((a, b) => wayTo(a) - wayTo(b))[0];
    if (!next) return pointTo(moment, { x: shipX, y: terrain.groundY(shipX), word: 'Ship', height: 160 });
    // Whatever is in the picture already has a small light above it.
    return pointTo(moment, { x: next.x, y: targetY(next, terrain), word: 'Discovery', isSecret: true });
  }

  /** At most one thing is said at a time: a hint, or one of the messages that wait. */
  private talk(seconds: number, isComplete: boolean): void {
    const { messages, quest, isAway } = this;
    this.titleSeconds = Math.max(0, this.titleSeconds - seconds);
    const { kind, prompt } = chooseHint(this.situation(isComplete), this.practice);
    const isBigMoment = isAway || this.titleSeconds > 0 || quest?.isCelebrating === true;
    messages.update(seconds, {
      isInDanger: kind === 'danger' || (quest?.isAlarmed ?? false),
      hasHandyHint: kind === 'handy',
      isBigMoment,
      // While a planet crosses the star, nobody begins to talk, and nobody disturbs somebody who drinks tea.
      // Whoever talks already may finish.
      isSkyMoment: !messages.isShowing && (this.tea.isOn || (this.sky?.isHushed ?? false)),
    });
    const isHintAllowed = !isAway && !this.tea.isOn && !messages.isShowing && (kind === 'danger' || !isBigMoment);
    this.hud.setPrompt(isHintAllowed ? this.pacer.pace(prompt, seconds) : null);
  }

  /** The newest find, as long as its line is on the screen or waits for its turn. */
  private get freshFind(): ScanTarget | undefined {
    return this.messages.has('find') ? this.lastFind : undefined;
  }

  /** What the suit cannot take much longer. A lack of air has its own words. */
  private get weather(): 'heat' | 'cold' | undefined {
    const { kind } = this.kit.planet.hazard;
    const isBad = this.suit.place === 'harsh' && this.suit.level < COMFORT.warnBelow;
    return isBad && kind !== 'air' ? kind : undefined;
  }

  /** Heat, cold and a last heart can be seen at the edges of the picture. */
  private showFeelings(): void {
    const { level, place } = this.suit;
    const unease = place === 'safe' ? 0 : 1 - level / GLOWS_BELOW;
    const isLastHeart = this.quest?.run.vitals.hearts === 1;
    if (unease > 0 && !this.isAway) this.hud.setGlow(this.kit.planet.hazard.kind, unease);
    else this.hud.setGlow(isLastHeart ? 'hearts' : undefined, LAST_HEART_GLOWS);
  }

  private situation(isComplete: boolean): Situation {
    const { scans } = this.app.save;
    const { nearby } = this.scanning;
    const { x, y } = this.explorer.walker;
    let near: Situation['nearby'];
    if (nearby?.kind === 'machine') near = 'machine';
    else if (nearby?.kind === 'target') {
      const isKnown = scans.has(nearby.target.id);
      // Right after a scan, the line about the find says how to read more.
      if (nearby.target !== this.freshFind) near = isKnown ? 'known-target' : 'new-target';
    }
    if (nearby?.kind === 'ship') near = 'ship';
    if (nearby?.kind === 'camp' && !this.tea.isOn) near = 'camp';
    return {
      totalScans: countAllFound(PLANETS, scans),
      nearby: near,
      machineHint: nearby?.kind === 'machine' ? nearby.machine.hint : undefined,
      errand: this.kit.stage.isRealityOn ? undefined : this.quest?.errandAt(x, y),
      peril: this.quest?.perilAt(x, y),
      isHonest: this.kit.stage.isRealityOn,
      hasJetpack: this.quest?.run.gear.hasJetpack,
      gust: this.quest?.run.winds.gustFor(x, y),
      isNearRisingAir: this.quest?.run.winds.isRisingNear(x, y),
      water: this.explorer.isSwimming
        ? {
            canLeap: this.kit.terrain.canLeapFrom(y),
            isAirLow: this.suit.place === 'harsh' && this.suit.level < COMFORT.warnBelow,
          }
        : undefined,
      isFlying: this.explorer.isFlying,
      isAtStep: isAtStep(this.kit.terrain, x, y),
      canJumpHigher: jumpHeight(this.explorer.gravity) > MOVE.shortestJump,
      isPlanetComplete: isComplete,
      hasMission: this.quest && !this.quest.run.mission.isDone,
      canFlyHome: this.quest?.run.mission.isDone,
      isEscaping: this.quest?.run.isEscaping,
      weather: this.weather,
      isOnDream: this.quest?.isOnDream(this.explorer.walker),
      wall: this.wallHere,
      treasure: this.quest?.treasureAt(x, y),
      seeds: this.quest?.seedsAt(this.explorer.walker),
      light: this.lightHere,
    };
  }

  /** A dream wall right in front of you, in the direction in which you look. */
  private get wallHere(): Situation['wall'] {
    const { walker } = this.explorer;
    const wall = this.quest && wallAhead(this.quest.run, walker, this.kit.terrain);
    if (!wall) return undefined;
    const isAhead = this.kit.stage.isRealityOn || (wall.side === walker.facing);
    return isAhead ? (walker.facing === 1 ? 'right' : 'left') : undefined;
  }

  /** Is there something about the golden paths that helps right here? */
  private get lightHere(): Situation['light'] {
    const { rides, walker, isGliding } = this.explorer;
    if (isGliding) return this.quest?.run.isAboveDream(walker) ? 'above-dream' : undefined;
    const isStanding = walker.standingOn !== null;
    return isStanding && !this.kit.stage.isRealityOn && rides.shimmersAt(walker.x, walker.y) ? 'shimmers' : undefined;
  }

  private finishScan(target: ScanTarget): void {
    const { save, audio } = this.app;
    const { planet } = this.kit;
    const isNew = !save.scans.has(target.id);
    this.practice.scanned = true;
    if (isNew) save.addScan(target.id);
    audio.play('scan-done');
    if (isNew) this.figure.gestureWith('read');

    const found = countFound(planet, save.scans);
    const total = planet.targets.length;
    this.hud.setScans(found, total);
    if (!isNew) {
      this.openBook((onClose) => openScanCard(this.app, target, { found, total, isNew, onClose }));
      return;
    }
    // The game goes on. Everything else about this find waits in the logbook.
    this.lastFind = target;
    this.messages.add({
      from: 'find',
      seconds: DISCOVERY.showSeconds,
      patience: DISCOVERY.patience,
      isAnswer: true,
      show: () => this.discovery.show(target),
      hide: () => this.discovery.hide(),
    });
    this.suit.refill();
    this.quest?.run.vitals.mend();
    this.quest?.sparkle(this.explorer.walker, FEW_SPARKS);
    if (found === total) {
      this.time.delayedCall(900, () => audio.play('planet-complete'));
      if (this.isCalm) this.callLima();
    }
    if (!save.isStoring && !this.hasWarnedAboutSaving) {
      this.hasWarnedAboutSaving = true;
      this.notify('Your browser will not let the game save. Keep this tab open.');
    }
  }

  /** In calm mode nobody repairs anything. So Lima talks as soon as somebody knows her planet as well as she did. */
  private callLima(): void {
    const { id } = this.kit.planet;
    const fresh = MESSAGES.findIndex(({ planetId }) => planetId === id);
    const on = new Set([...lightsOn(PLANETS, this.app.save, true), fresh]);
    this.lima.begin(messageOf(id).said, { on, fresh }, undefined, false);
  }

  /** A message at the top that everybody should see. It may even be shown in danger. */
  private notify(text: string): void {
    this.messages.add({
      from: 'notice',
      seconds: NOTICE_SECONDS,
      patience: Infinity,
      isUrgent: true,
      // The queue takes it away, long before its own time is over.
      show: () => showToast(this.app, text, NOTICE_SECONDS * 10),
      hide: hideToast,
    });
  }

  /** The whole card of the newest find, or else the logbook. */
  private readMore(): void {
    const target = this.freshFind;
    if (!target) return this.showLogbook();
    const { planet } = this.kit;
    this.messages.drop('find');
    const found = countFound(planet, this.app.save.scans);
    this.app.save.unread.delete(target.id);
    this.hud.markNews();
    this.openBook((onClose) => openScanCard(this.app, target, { found, total: planet.targets.length, isNew: false, onClose }));
  }

  /** Discoveries, stones, steps and quiet moments all change what the music does. */
  private tellMusic(): void {
    const { audio, save } = this.app;
    const { walker } = this.explorer;
    audio.setMood({
      ...moodOf(this.kit.planet, save.scans, save.stones),
      isResting: this.inner.isResting || (this.sky?.isHushed ?? false),
      isInDanger: (this.quest?.isAlarmed ?? false) && !this.app.ui.isMenuOpen,
      pace: Math.abs(walker.vx) > 20 ? 1 : 0,
      hint: this.scanning.hintFor(save.scans, walker.x),
    });
  }

  /** Climb in and take off. The star map is waiting. */
  private board(): void {
    const { audio, settings } = this.app;
    if (settings.values.reducedMotion) return this.flyHome();
    this.isLeaving = true;
    this.scanning.letGo();
    audio.play('hatch');
    this.figure.climbIn(this.kit.planet.layout.shipX, () => {
      this.ship.liftOff();
      audio.setLoop('thruster', 1);
      this.time.delayedCall(SHIP.leaveSeconds * 1000, () => this.flyHome());
    });
  }

  /** The Enter key: it goes on from line to line, and at the very end it flies home. */
  private goOn(): void {
    const { quest, lima } = this;
    if (quest?.isTalking) quest.next();
    else if (lima.isOn) lima.next();
    else if (quest?.run.mission.isDone) this.flyHome();
  }

  private flyHome(): void {
    // The circle closes around the explorer, or around the ship that has just taken off.
    const { x, y } = this.hero;
    const around = this.isLeaving ? { x, y: 150 } : { x, y: Phaser.Math.Clamp(y, 90, VIEW.height - 90) };
    this.goTo(SCENES.starMap, { cameFrom: this.kit.planet.id } satisfies StarMapData, around);
  }

  /** The suit had enough. Fade out, wake up at the ship, and keep every scan. */
  private async returnToShip(): Promise<void> {
    if (this.app.curtain.isBusy) return;
    const { layout, hazard } = this.kit.planet;
    this.app.audio.play('back-to-ship');
    this.figure.fall();
    await this.wakeUpAt(
      () => layout.shipX,
      `${WORN_OUT[hazard.kind]}, so the ship picked you up. Your scans are safe.`,
    );
  }

  /** No hearts left. Fade out, wake up at a checkpoint, and keep everything you found. */
  private async fallAsleep(by: Harm): Promise<void> {
    const { quest } = this;
    if (!quest || this.app.curtain.isBusy) return;
    this.app.audio.play('down');
    this.scanning.interrupt();
    // Not every countdown belongs to a flare.
    this.figure.fall();
    const cause = by === 'time' && quest.run.mission.gale > 0 ? 'squall' : by;
    await this.wakeUpAt(() => {
      quest.restart();
      if (this.kit.stage.isRealityOn) this.toggleReality();
      return quest.run.restartX;
    }, `${WHAT_HAPPENED[cause]} Everything you found is safe. Try again!`);
  }

  /** @param place called in the dark. It gets everything ready and says where to wake up. */
  private async wakeUpAt(place: () => number, message: string): Promise<void> {
    const { curtain, keys } = this.app;
    this.isReturning = true;
    this.messages.drop('find');
    this.messages.drop('thought');
    this.tea.end();
    await this.pauseFor(LAST_MOMENT_SECONDS);
    await curtain.close();
    this.explorer.returnTo(place());
    this.sky?.interrupt();
    this.figure.resetScarf();
    this.rig.jumpTo(this.explorer.walker);
    this.suit.refill();
    keys.releaseAll();
    this.isReturning = false;
    this.notify(message);
    this.figure.getUp();
    await curtain.open();
  }

  private pauseFor(seconds: number): Promise<void> {
    return new Promise((done) => this.time.delayedCall(seconds * 1000, done));
  }

  /** On the way to somewhere else. The buttons on the screen can wait. */
  private get isAway(): boolean {
    return this.isReturning || this.isLeaving;
  }

  /** Somebody pressed the key. If that was too quick for the picture, it happens a moment later. */
  private askForReality(): void {
    this.wantsSwitch = this.sinceSwitch < REALITY.pauseSeconds;
    if (!this.wantsSwitch) this.toggleReality();
  }

  private toggleReality(): void {
    const { stage } = this.kit;
    const { audio } = this.app;
    const { quest } = this;
    if (quest && !stage.isRealityOn && !quest.run.canLook) {
      audio.play('too-tired');
      this.hud.refuse();
      return;
    }
    if (stage.isRealityOn) {
      this.practice.steppedIntoDream ||= this.lightHere === 'above-dream';
      quest?.run.leaveReality();
    }
    this.sinceSwitch = 0;
    this.figure.gestureWith('visor');
    stage.toggleReality();
    this.practice.usedReality = true;
    this.hud.setReality(stage.isRealityOn);
    audio.setRealityView(stage.isRealityOn);
    audio.play(stage.isRealityOn ? 'reality-on' : 'reality-off');
  }

  private showLogbook(): void {
    if (this.isAway) return;
    const extraPages = [...limaPages(this.app.save, this.isCalm), ...bonusPages(this.app.save)];
    this.openBook((onClose) => openLogbook(this.app, { planetId: this.kit.planet.id, extraPages, onClose }));
  }

  /** The explorer takes out the small book, and it unfolds into the window that you read. */
  private openBook(open: (onClose: () => void) => MenuHandle): void {
    this.isBookOpen = true;
    const { element } = open(() => {
      this.isBookOpen = false;
      this.figure.closeBook();
      this.hud.markNews();
    });
    unfoldFrom(element, this.hero);
  }

  /** What the small boxes do not show all the time. */
  private get aboutPlace(): PauseActions['about'] {
    const { planet } = this.kit;
    const counts = [`${countFound(planet, this.app.save.scans)} of ${planet.targets.length} discoveries`];
    if (this.quest) counts.push(this.quest.shardWords);
    return { name: planet.name, mission: this.quest?.run.mission.mission.title, counts };
  }

  /** The world waits, and you walk around with a camera. */
  private openPhotoMode(): void {
    if (this.isAway || this.photo || this.app.ui.isMenuOpen) return;
    hideRestHint();
    this.photo = new PhotoMode(this.app, this.kit, this.rig, this.figure, () => (this.photo = undefined));
  }

  private showPause(reason?: 'away'): void {
    if (this.isAway) return;
    const lastRadio = this.quest?.lastRadio;
    openPauseMenu(this.app, {
      doing: this.quest ? 'adventure' : 'walking',
      ...(reason && { reason }),
      canFlyHome: this.quest?.run.mission.isDone === true,
      ...(lastRadio && { lastRadio }),
      about: this.aboutPlace,
      moves: {
        canSwim: this.kit.planet.layout.sea !== undefined,
        canFly: this.kit.planet.layout.sky !== undefined,
        hasJetpack: this.quest?.run.gear.hasJetpack,
      },
      onResume: () => {},
      onLogbook: () => this.showLogbook(),
      onPhoto: () => this.openPhotoMode(),
      onLeave: () => this.flyHome(),
      leaveLabel: 'Back to the star map',
      onSaveErased: () => this.goTo(SCENES.title),
    });
  }
}
