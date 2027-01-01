import type Phaser from 'phaser';
import { ShootingStars } from '../art/shootingStars';
import { SkyComet } from '../art/skyComet';
import { STAR_MAP, VIEW } from '../config/tuning';
import { adventureOf } from '../data/adventures';
import { teaId } from '../data/camps';
import { planetById, PLANETS, SYSTEMS } from '../data/planets';
import type { Planet } from '../data/types';
import { MESSAGES } from '../data/story';
import { UPGRADES } from '../data/upgrades';
import { bestTime, medalsOf } from '../logic/adventure/medals';
import { shardsLeft, stateOf } from '../logic/adventure/purse';
import { isMissionDone, shardsFound } from '../logic/adventure/saved';
import { ramp } from '../logic/ease';
import { needsPilot } from '../logic/flight/needsPilot';
import { flightShardsFound, SHARDS_PER_FLIGHT } from '../logic/flight/saved';
import { layoutSystem, quietSpot, type SystemSpot } from '../logic/starMapLayout';
import { lightsOn, mapGoal } from '../logic/goal';
import type { Point } from '../logic/lens';
import { isOpen, isTripOver, nextStop } from '../logic/trip';
import { bonusPages } from '../space/bonusPage';
import { addDeepField, DeepFieldView } from '../space/deepField';
import { MapMenu, SIGNAL_WIDTH, type MapAdventure } from '../space/mapMenu';
import type { PlanetAdventure } from '../space/briefing';
import { discoverSecret, placeSecret } from '../space/secret';
import { limaPages } from '../space/limaPage';
import { HeroPlanet } from '../space/heroPlanet';
import { MapCamera } from '../space/mapCamera';
import { MapShip } from '../space/mapShip';
import { MAP_DEPTHS, SystemView } from '../space/systemView';
import { Trail } from '../space/trail';
import { warmUpWarp } from '../space/warp/warmUp';
import '../styles/star-map.css';
import '../styles/briefing.css';
import { GoalBar } from '../ui/goalBar';
import { isNewLesson, openLesson, spotOf } from '../ui/lessonCard';
import { openLogbook } from '../ui/logbook';
import { openSettings } from '../ui/settingsWindow';
import { openWorkshop } from '../ui/workshop';
import { BaseScene, SCENES, type SceneKey } from './baseScene';
import type { SurfaceData } from './surfaceScene';
import type { TravelData } from './travelScene';

export interface StarMapData {
  /** The planet we have just left. */
  cameFrom?: string;
}

/** The sky is far away, so it follows the view only by this share. */
const SKY_FOLLOWS = 0.35;
/** On the way out, the stars become long lines, and then the next picture takes over. In seconds. */
const LEAVES = { stretch: 34, from: 0.2, full: 1.1, next: 0.74, speed: 1500 };

/** Pick where to go. Everything here is built from data/planets. */
/** As soon as the map has opened, the next flight gets ready in the background. In seconds. */
const WARMS_UP_AFTER = 0.9;
/** The map has to be there first, and then somebody explains it. In seconds. */
const EXPLAINS_AFTER = 2.2;

export class StarMapScene extends BaseScene {
  private view = new DeepFieldView();
  private sky!: Phaser.GameObjects.Shader;
  private isStill = false;
  private isCalm = false;
  private map!: MapMenu;
  private trail!: Trail;
  private eye!: MapCamera;
  private ship!: MapShip;
  private hero!: HeroPlanet;
  private wishes!: ShootingStars;
  private comet!: SkyComet;
  private systems: readonly SystemView[] = [];
  /** The planet whose card is open. */
  private chosen: Planet | undefined;
  /** Where the stars bend around something dark. */
  private lens: Point = { x: 0, y: 0 };
  private drifted = 0;
  private leavingFor: number | undefined;

  constructor() {
    super(SCENES.starMap);
  }

  create({ cameFrom }: StarMapData): void {
    const { audio, save, settings, ui } = this.app;
    audio.setAmbience('space');
    this.isCalm = settings.values.calmMode;
    this.isStill = settings.values.reducedMotion;
    const isStill = (): boolean => this.isStill;
    this.drifted = 0;
    this.leavingFor = undefined;
    this.chosen = undefined;

    this.view = new DeepFieldView();
    this.sky = addDeepField(this, this.view).setDepth(MAP_DEPTHS.sky);
    this.eye = new MapCamera(this.cameras.main, isStill);

    const systems = SYSTEMS.map((system) => layoutSystem(system, PLANETS));
    const spot = quietSpot(systems);
    this.lens = spot;
    const isOver = save.endingOpen || isTripOver(PLANETS, save);
    this.trail = this.addTrail(systems, spot, cameFrom);
    const lit = new Set(PLANETS.map(({ id }) => id).filter((id) => save.steps.has(teaId(id))));
    const locked = new Set(PLANETS.filter((it) => !isOpen(PLANETS, it, save, this.isCalm)).map(({ id }) => id));
    const opens = this.justOpened(cameFrom);
    this.systems = systems.map((system) => new SystemView(this, system, cameFrom, lit, { locked, ...(opens && { opens }) }));
    const places = systems.flatMap(({ planets }) => planets);
    const placeOf = (planet: Planet | undefined): (typeof places)[number] | undefined =>
      places.find((it) => it.planet === planet);
    this.wishes = new ShootingStars(this, { x: 60, y: 30, width: 1160, height: 380 }, [7, 17], isStill, MAP_DEPTHS.wishes);
    this.comet = new SkyComet(this, 34, isStill, MAP_DEPTHS.wishes);
    this.hero = new HeroPlanet(this, this.eye, MAP_DEPTHS.card, isStill, ({ id }) => locked.has(id));
    // It starts where we have just been. After that, it follows the planet you pick.
    const home = placeOf(cameFrom ? planetById(cameFrom) : undefined) ?? placeOf(PLANETS[0]) ?? places[0];
    this.ship = new MapShip(this, home, { behind: MAP_DEPTHS.behind, front: MAP_DEPTHS.front }, isStill);

    const goBack = (): void => {
      audio.play('close');
      this.goTo(SCENES.title);
    };
    const map = new MapMenu(systems, save, {
      onChoose: (planet) => {
        const isNew = planet !== undefined && this.chosen !== undefined && planet !== this.chosen;
        this.chosen = planet;
        for (const system of this.systems) system.choose(planet?.id);
        const place = placeOf(planet);
        this.eye.leanTo(place ?? spot);
        // The ship does not know the way to a planet that Lima has not talked about yet.
        if (!place || locked.has(place.planet.id)) return;
        this.ship.flyTo(place);
        // The very first card opens by itself. Only a choice of yours makes a sound.
        if (isNew) audio.play('orbit', { year: place.yearDays, side: (place.x / VIEW.width) * 2 - 1 });
      },
      onPoint: (planet) => {
        for (const system of this.systems) system.point(planet?.id);
      },
      onLook: (place) => this.eye.lookAt(place),
      onTouchSky: (place) => {
        this.wishes.wish(this.eye.toMap(place));
        if (!this.isStill) audio.play('shard', { side: (place.x / VIEW.width) * 2 - 1, strength: 1 - place.y / 620, nearness: 0.6 });
      },
      onTravel: (planet) => {
        audio.play('click');
        this.leave(SCENES.travel, { planetId: planet.id, isPilot: needsPilot(planet.id, settings.values) } satisfies TravelData);
      },
      onAgain: (planet) => {
        audio.play('click');
        this.leave(SCENES.surface, { planetId: planet.id, again: true } satisfies SurfaceData);
      },
      onTravelToSecret: () => {
        audio.play('click');
        this.goTo(SCENES.ending);
      },
      onLogbook: (planet) => {
        openLogbook(this.app, {
          ...(planet && { planetId: planet.id }),
          extraPages: [...limaPages(save, this.isCalm), ...bonusPages(save)],
          onClose: () => this.map.refresh(),
        });
      },
      onSettings: () => {
        const settingsWindow = openSettings(this.app, {
          // This map still shows the old progress, so leave it.
          onSaveErased: () => {
            settingsWindow.close();
            this.goTo(SCENES.title);
          },
          // Calm mode changes what the map shows, so the map is built anew.
          onClose: () => {
            if (settings.values.calmMode !== this.isCalm) this.goTo(SCENES.starMap);
          },
        });
      },
      onWorkshop: () => this.showWorkshop(),
      onBack: goBack,
    }, this.isCalm ? undefined : this.adventure, cameFrom ? planetById(cameFrom) : undefined, isOver && !save.endingSeen);
    this.map = map;
    const menu = ui.openMenu(map.element, {
      onEscape: goBack,
      onKey: (code) => map.useKey(code),
    });

    const stopWatching = settings.watch(({ reducedMotion }) => {
      this.isStill = reducedMotion;
      this.view.twinkle = reducedMotion ? 0 : 1;
      for (const system of this.systems) system.setStill(reducedMotion);
    });
    this.onEnd(() => {
      stopWatching();
      menu.close();
      audio.setLoop('thruster', 0);
    });

    const goal = new GoalBar(ui, 'map');
    this.onEnd(() => goal.destroy());
    const showGoal = (): void => goal.set(mapGoal(PLANETS, save, this.isCalm));
    if (!save.endingSeen) map.showSignal(spot, isOver);
    if (isOver) this.revealSecret(spot, map, showGoal);
    if (!isOver || save.endingSeen) showGoal();
    this.update(0, 0);
    // Whoever comes back sees the planet again first, and then everything around it.
    this.reveal(cameFrom ? this.eye.toScreen(home) : undefined);
    if (!this.isStill) this.time.delayedCall(WARMS_UP_AFTER * 1000, () => warmUpWarp(this));
    this.time.delayedCall(EXPLAINS_AFTER * 1000, () => this.explain(placeOf(nextStop(PLANETS, save, this.isCalm))));
  }

  /** The first time here, and the first time that there is enough for something new. */
  private explain(next: { x: number; y: number; size: number } | undefined): void {
    const { app, map } = this;
    if (app.curtain.isBusy || app.ui.openMenus > 1 || this.leavingFor !== undefined) return;
    const isNew = lightsOn(PLANETS, app.save, this.isCalm).size === 0;
    if (isNew && next && isNewLesson(app, 'map')) {
      openLesson(app, 'map', { ...this.eye.toScreen(next), radius: next.size * this.eye.closeness * 2.1 });
    } else if (!this.isCalm && this.adventure.purse().canBuild && isNewLesson(app, 'workshop')) {
      openLesson(app, 'workshop', spotOf(map.workshopButton));
    }
  }

  override update(_time: number, delta: number): void {
    const seconds = this.secondsOf(delta);
    if (this.leavingFor !== undefined) this.leavingFor += seconds;
    this.ship.update(seconds);
    this.eye.update(seconds);
    this.moveSky(seconds);
    for (const system of this.systems) system.update(seconds);
    this.trail.update(seconds);
    this.wishes.update(seconds);
    this.comet.update(seconds);
    this.hero.show(this.map.isCardSmall && this.leavingFor === undefined ? this.chosen : undefined);
    this.hero.update(seconds);
    this.map.follow(this.eye.toScreen({ x: 0, y: 0 }), this.eye.closeness);
  }

  /** The far stars drift by very slowly, unless everything should be still. */
  private moveSky(seconds: number): void {
    const { eye, view, sky, leavingFor = 0 } = this;
    const speed = ramp(leavingFor, LEAVES.from, LEAVES.full);
    if (!this.isStill) this.drifted += (STAR_MAP.driftSpeed + LEAVES.speed * speed) * seconds;
    const { offset, closeness } = eye;
    // Later, the view hurries after the ship. The sky is so far away that it stays where it is.
    const share = leavingFor > 0 ? 0 : SKY_FOLLOWS;
    view.scroll.x = STAR_MAP.skyStart.x + this.drifted + offset.x * share;
    view.scroll.y = STAR_MAP.skyStart.y + offset.y * share;
    view.stretch = 1 + LEAVES.stretch * speed;
    Object.assign(view.lens, eye.toScreen(this.lens));
    // The sky always fills the whole picture, wherever the view goes.
    sky
      .setPosition(VIEW.width / 2 + offset.x, VIEW.height / 2 + offset.y)
      .setDisplaySize(VIEW.width / closeness, VIEW.height / closeness);
  }

  /** The ship takes off, the stars become lines, and the next picture takes over. */
  private leave(key: SceneKey, data: object): void {
    if (this.leavingFor !== undefined) return;
    if (this.isStill) return this.goTo(key, data);
    const { audio, ui } = this.app;
    this.leavingFor = 0;
    ui.setAsleep(true);
    this.map.leave();
    this.ship.leave();
    this.eye.leaveWith(() => this.ship.position);
    audio.setLoop('thruster', 0.7);
    audio.play('swoosh', { strength: 1 });
    this.time.delayedCall(LEAVES.next * 1000, () => this.goTo(key, data));
  }

  /** The planet that has just opened, because the one before it was finished a moment ago. */
  private justOpened(cameFrom: string | undefined): string | undefined {
    const { save } = this.app;
    const index = MESSAGES.findIndex(({ planetId }) => planetId === cameFrom);
    const next = MESSAGES[index + 1];
    if (index === -1 || !next) return undefined;
    const planet = planetById(next.planetId);
    const isFresh = !planet.targets.some(({ id }) => save.scans.has(id));
    return isFresh && isOpen(PLANETS, planet, save, this.isCalm) ? planet.id : undefined;
  }

  /** The way of Lima, up to the next stop. */
  private addTrail(systems: readonly SystemSpot[], spot: Point, cameFrom: string | undefined): Trail {
    const on = lightsOn(PLANETS, this.app.save, this.isCalm);
    const firstDark = MESSAGES.findIndex((_, index) => !on.has(index));
    const done = firstDark === -1 ? MESSAGES.length : firstDark;
    const isNew = done > 0 && MESSAGES[done - 1].planetId === cameFrom;
    return new Trail(this, systems, spot, SIGNAL_WIDTH, done, isNew, () => this.isStill);
  }

  private showWorkshop(): void {
    openWorkshop(
      this.app,
      () => this.map.refresh(),
      () => this.map.findFocus(),
    );
  }

  private get adventure(): MapAdventure {
    const { save } = this.app;
    return {
      purse: () => {
        const shards = shardsLeft(PLANETS, save);
        return { shards, canBuild: UPGRADES.some((it) => stateOf(it, save.upgrades, shards) === 'ready') };
      },
      about: (planet) => this.aboutAdventure(planet),
    };
  }

  private aboutAdventure(planet: Planet): PlanetAdventure | undefined {
    const { save } = this.app;
    const adventure = adventureOf(planet.id);
    if (!adventure) return undefined;
    const { brief, mission, shards, needs, dangers } = adventure;
    const found = shardsFound(planet, adventure, save.shards).length + flightShardsFound(planet, save.shards).length;
    const isClosed = needs !== undefined && !save.upgrades.has(needs.upgrade);
    return {
      mission: mission.title,
      isMissionDone: isMissionDone(planet, adventure, save.steps),
      ...brief,
      dangers: dangers.map(({ name }) => name),
      reward: mission.reward,
      shards: { found, total: shards.length + SHARDS_PER_FLIGHT },
      medals: medalsOf(planet, adventure, save),
      swift: mission.swift,
      best: bestTime(planet, save.steps),
      ...(isClosed && { closed: { why: needs.why, onWorkshop: () => this.showWorkshop() } }),
    };
  }

  private revealSecret(spot: Point, map: MapMenu, showGoal: () => void): void {
    const { audio, save } = this.app;
    const onShown = (): void => {
      map.showSecret(spot, STAR_MAP.secretDarkRadius, save.endingSeen);
      showGoal();
    };
    if (save.endingSeen) {
      placeSecret(this.view, spot);
      onShown();
      return;
    }
    // Nothing else moves while the sky begins to bend.
    this.eye.isHeld = true;
    discoverSecret(this, audio, this.view, spot, this.isStill, {
      setHushed: (isHushed) => map.setHushed(isHushed),
      onShown: () => {
        this.eye.isHeld = false;
        onShown();
      },
    });
  }
}
