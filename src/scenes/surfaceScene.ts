import { MOVE, SHIP, VIEW } from '../config/tuning';
import { PLANETS, planetById } from '../data/planets';
import type { ScanTarget } from '../data/types';
import type { ArtKit, Moment, WorldArt } from '../art/kit';
import { Pictures } from '../art/pictures';
import { CREATE_WORLD } from '../art/worlds';
import { isAtStep } from '../logic/nearby';
import { countAllFound, countFound, isPlanetComplete } from '../logic/progress';
import { choosePrompt, type Practice, type Situation } from '../logic/prompts';
import { Terrain } from '../logic/terrain';
import { bonusPages } from '../space/bonusPage';
import { CameraRig } from '../surface/cameraRig';
import { Explorer } from '../surface/explorer';
import { ExplorerView } from '../surface/explorerView';
import { honestLabels } from '../surface/honestLabels';
import { ParkedShip } from '../surface/parkedShip';
import { Scanning } from '../surface/scanning';
import { Stage } from '../surface/stage';
import { Suit } from '../surface/suit';
import { openLogbook } from '../ui/logbook';
import { openPauseMenu } from '../ui/pauseMenu';
import { openScanCard } from '../ui/scanCard';
import { SurfaceHud } from '../ui/surfaceHud';
import { showToast } from '../ui/toast';
import { WorldLabels } from '../ui/worldLabels';
import { BaseScene, SCENES } from './baseScene';

export interface SurfaceData {
  planetId: string;
}

/** Walking around on a planet. The parts do the work, this file connects them. */
export class SurfaceScene extends BaseScene {
  private kit!: ArtKit;
  private world!: WorldArt;
  private ship!: ParkedShip;
  private explorer!: Explorer;
  private figure!: ExplorerView;
  private rig!: CameraRig;
  private scanning!: Scanning;
  private suit!: Suit;
  private hud!: SurfaceHud;
  private labels!: WorldLabels;
  /** Seconds since the player arrived. */
  private elapsed = 0;
  /** True while the suit brings the player back to the ship. */
  private isReturning = false;
  /** True once the player is on board and the ship takes off. */
  private isLeaving = false;
  private hasLeftShip = false;
  /** Kept between planets, so nothing is taught twice. */
  private readonly practice: Practice = {
    walked: false,
    jumped: false,
    openedLogbook: false,
    usedReality: false,
  };

  constructor() {
    super(SCENES.surface);
  }

  create({ planetId }: SurfaceData): void {
    const { audio, settings } = this.app;
    const planet = planetById(planetId);
    const isStill = (): boolean => settings.values.reducedMotion;
    this.kit = {
      scene: this,
      stage: new Stage(this, isStill),
      pictures: new Pictures(this),
      planet,
      terrain: new Terrain(planet.layout),
      isStill,
    };
    this.elapsed = 0;
    this.isReturning = false;
    this.isLeaving = false;
    this.hasLeftShip = false;

    this.world = CREATE_WORLD[planet.terrain](this.kit);
    this.ship = new ParkedShip(this.kit, this.world);
    this.scanning = new Scanning(this.kit, this.world, audio);
    this.explorer = new Explorer(planet, this.kit.terrain);
    this.figure = new ExplorerView(this.kit, this.explorer);
    this.rig = new CameraRig(this.kit.stage.cameras, planet.layout, this.explorer.walker);
    this.suit = new Suit(planet, () => audio.play('suit-warning'));
    this.labels = new WorldLabels(this.app);
    this.hud = new SurfaceHud(this.app, planet, {
      onLogbook: () => this.showLogbook(),
      onReality: () => this.toggleReality(),
      onPause: () => this.showPause(),
    });
    this.hud.setScans(countFound(planet, this.app.save.scans), planet.targets.length);

    audio.setAmbience(planet.terrain);
    this.playForDiscoveries();
    this.onEnd(() => {
      this.scanning.silence();
      audio.setRealityView(false);
      this.hud.destroy();
      this.labels.destroy();
    });
    this.reveal();
  }

  override update(_time: number, delta: number): void {
    const seconds = delta / 1000;
    const isWaiting = this.app.ui.isMenuOpen || this.isReturning || this.isLeaving;
    const stepped = !isWaiting && this.play(seconds);
    this.draw(seconds, stepped);
  }

  /** Everything the player does. @returns true if a boot touched the ground. */
  private play(seconds: number): boolean {
    const { keys, audio } = this.app;
    const { explorer, scanning, practice } = this;
    const { walker } = explorer;

    const news = explorer.update(seconds, keys);
    const stepped = this.figure.update(seconds, news, scanning.progress > 0);
    if (news.jumped) audio.play('jump');
    if (news.landingSpeed > MOVE.softLanding) {
      audio.play('land', { strength: Math.min(1, news.landingSpeed / MOVE.takeoffSpeed) });
    } else if (stepped) {
      audio.play('step');
    }
    practice.walked ||= walker.vx !== 0;
    practice.jumped ||= news.jumped;

    const finished = scanning.act(seconds, walker, keys.isDown('scan'));
    this.hasLeftShip ||= scanning.nearby?.kind !== 'ship';
    if (finished?.kind === 'target') this.finishScan(finished.target);
    else if (finished?.kind === 'ship') this.board();
    else if (this.suit.update(seconds, walker.x, walker.y)) void this.returnToShip();
    else if (keys.takePress('reality')) this.toggleReality();
    else if (keys.takePress('logbook')) this.showLogbook();
    else if (keys.takePress('pause')) this.showPause();
    return stepped;
  }

  /** Everything that moves by itself, also while a window is open. */
  private draw(seconds: number, stepped: boolean): void {
    const { rig, scanning, explorer } = this;
    const { planet, stage } = this.kit;
    const { drawX: x, drawY: y, walker } = explorer;
    this.elapsed += seconds;

    rig.follow({ x, y }, Math.abs(walker.vx) > 20 ? walker.facing : 0, seconds);
    const { scrollX, scrollY } = rig;
    const moment: Moment = {
      seconds,
      time: this.elapsed,
      scrollX,
      scrollY,
      along: scrollX / (planet.layout.width - VIEW.width),
      explorer: { x, y, stepped },
    };
    const { scans } = this.app.save;
    const isComplete = isPlanetComplete(planet, scans);
    this.world.update(moment);
    this.ship.update(seconds);
    scanning.draw(moment, (id) => (id === 'ship' ? isComplete : !scans.has(id)));
    stage.update(seconds, { x: x - scrollX, y: y - scrollY - 30 });

    this.hud.setComfort(this.suit.level, this.suit.place);
    if (this.isLeaving) this.hud.setPrompt(null);
    else this.hud.setPrompt(choosePrompt(this.situation(isComplete), this.practice));
    const isHonest = stage.isRealityOn && stage.realityAmount > 0.6 && !this.isLeaving;
    const spotOf = (target: ScanTarget) => scanning.spotOf(target.id, moment);
    const isFound = (target: ScanTarget): boolean => scans.has(target.id);
    this.labels.update(isHonest ? honestLabels(this.kit, moment, spotOf, isFound) : []);
  }

  private situation(isComplete: boolean): Situation {
    const { scans } = this.app.save;
    const { nearby } = this.scanning;
    const { x, y } = this.explorer.walker;
    let near: Situation['nearby'];
    if (nearby?.kind === 'target') near = scans.has(nearby.target.id) ? 'known-target' : 'new-target';
    // Right after landing, nobody needs to hear how to leave again.
    else if (nearby && this.hasLeftShip) near = 'ship';
    return {
      totalScans: countAllFound(PLANETS, scans),
      nearby: near,
      isAtStep: isAtStep(this.kit.terrain, x, y),
      isPlanetComplete: isComplete,
    };
  }

  private finishScan(target: ScanTarget): void {
    const { save, audio } = this.app;
    const { planet } = this.kit;
    const isNew = !save.scans.has(target.id);
    if (isNew) save.addScan(target.id);
    audio.play('scan-done');
    this.playForDiscoveries();

    const found = countFound(planet, save.scans);
    const total = planet.targets.length;
    this.hud.setScans(found, total);
    const onClose = (): void => {
      if (!save.isStoring) {
        showToast(this.app, 'Your browser will not let the game save. Keep this tab open.');
      } else if (isNew && found === total) {
        audio.play('planet-complete');
        showToast(this.app, `You found everything on ${planet.name}! Your ship is waiting.`);
      }
    };
    openScanCard(this.app, target, { found, total, isNew, onClose });
  }

  /** Every discovery adds another voice to the music of the planet. */
  private playForDiscoveries(): void {
    const { planet } = this.kit;
    const { save, audio } = this.app;
    audio.setDiscoveries(countFound(planet, save.scans) / planet.targets.length);
  }

  /** Climb in and take off. The star map is waiting. */
  private board(): void {
    const { audio, settings } = this.app;
    if (settings.values.reducedMotion) return this.goTo(SCENES.starMap);
    this.isLeaving = true;
    this.scanning.letGo();
    this.figure.hide();
    this.ship.liftOff();
    audio.setLoop('thruster', 1);
    this.time.delayedCall(SHIP.leaveSeconds * 1000, () => this.goTo(SCENES.starMap));
  }

  /** The suit had enough. Fade out, wake up at the ship, and keep every scan. */
  private async returnToShip(): Promise<void> {
    const { audio, curtain, keys } = this.app;
    const { planet } = this.kit;
    if (curtain.isBusy) return;
    this.isReturning = true;
    audio.play('back-to-ship');
    await curtain.close();
    this.explorer.returnTo(planet.layout.shipX);
    this.figure.resetScarf();
    this.rig.jumpTo(this.explorer.walker);
    this.suit.refill();
    keys.releaseAll();
    this.isReturning = false;
    const feeling = planet.hazard.kind === 'heat' ? 'hot' : 'cold';
    showToast(this.app, `That got too ${feeling}, so the ship picked you up. Your scans are safe.`);
    await curtain.open();
  }

  private toggleReality(): void {
    const { stage } = this.kit;
    const { audio } = this.app;
    stage.toggleReality();
    this.practice.usedReality = true;
    this.hud.setReality(stage.isRealityOn);
    audio.setRealityView(stage.isRealityOn);
    audio.play(stage.isRealityOn ? 'reality-on' : 'reality-off');
  }

  private showLogbook(): void {
    this.practice.openedLogbook = true;
    openLogbook(this.app, {
      planetId: this.kit.planet.id,
      extraPages: bonusPages(this.app.save),
      onClose: () => {},
    });
  }

  private showPause(): void {
    openPauseMenu(this.app, {
      doing: 'walking',
      onResume: () => {},
      onLogbook: () => this.showLogbook(),
      onLeave: () => this.goTo(SCENES.starMap),
      leaveLabel: 'Back to the star map',
      onSaveErased: () => this.goTo(SCENES.title),
    });
  }
}
