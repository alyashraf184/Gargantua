import { STAR_MAP } from '../config/tuning';
import { adventureOf } from '../data/adventures';
import { planetById, PLANETS, SYSTEMS } from '../data/planets';
import type { Planet } from '../data/types';
import { UPGRADES } from '../data/upgrades';
import { bestTime, medalsOf } from '../logic/adventure/medals';
import { shardsLeft, stateOf } from '../logic/adventure/purse';
import { isMissionDone, shardsFound } from '../logic/adventure/saved';
import { needsPilot } from '../logic/flight/needsPilot';
import { flightShardsFound, SHARDS_PER_FLIGHT } from '../logic/flight/saved';
import { layoutSystem, quietSpot, type SystemSpot } from '../logic/starMapLayout';
import { isTripOver } from '../logic/trip';
import { bonusPages } from '../space/bonusPage';
import { addDeepField, DeepFieldView } from '../space/deepField';
import { MapMenu, type MapAdventure } from '../space/mapMenu';
import type { PlanetAdventure } from '../space/briefing';
import { discoverSecret, placeSecret } from '../space/secret';
import { SystemView } from '../space/systemView';
import '../styles/star-map.css';
import '../styles/briefing.css';
import { openLogbook } from '../ui/logbook';
import { openSettings } from '../ui/settingsWindow';
import { openWorkshop } from '../ui/workshop';
import { BaseScene, SCENES } from './baseScene';
import type { SurfaceData } from './surfaceScene';

export interface StarMapData {
  /** The planet we have just left. */
  cameFrom?: string;
}

/** Pick where to go. Everything here is built from data/planets. */
export class StarMapScene extends BaseScene {
  private view = new DeepFieldView();
  private isStill = false;
  private isCalm = false;
  private map!: MapMenu;

  constructor() {
    super(SCENES.starMap);
  }

  create({ cameFrom }: StarMapData): void {
    const { audio, save, settings, ui } = this.app;
    audio.setAmbience('space');
    this.isCalm = settings.values.calmMode;

    this.view = new DeepFieldView();
    Object.assign(this.view.scroll, STAR_MAP.skyStart);
    addDeepField(this, this.view);

    const systems = SYSTEMS.map((system) => layoutSystem(system, PLANETS));
    const drawn = systems.map((system) => new SystemView(this, system));

    const goBack = (): void => {
      audio.play('close');
      this.goTo(SCENES.title);
    };
    const map = new MapMenu(systems, save, {
      onChoose: (planet) => drawn.forEach((system) => system.choose(planet?.id)),
      onTravel: (planet) => {
        audio.play('click');
        const isPilot = needsPilot(planet.id, settings.values);
        this.goTo(isPilot ? SCENES.flight : SCENES.travel, { planetId: planet.id });
      },
      onAgain: (planet) => {
        audio.play('click');
        this.goTo(SCENES.surface, { planetId: planet.id, again: true } satisfies SurfaceData);
      },
      onTravelToSecret: () => {
        audio.play('click');
        this.goTo(SCENES.ending);
      },
      onLogbook: (planet) => {
        openLogbook(this.app, {
          ...(planet && { planetId: planet.id }),
          extraPages: bonusPages(save),
          onClose: () => {},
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
    }, this.isCalm ? undefined : this.adventure, cameFrom ? planetById(cameFrom) : undefined);
    this.map = map;
    const menu = ui.openMenu(map.element, {
      onEscape: goBack,
      onKey: (code) => map.useKey(code),
    });

    const stopWatching = settings.watch(({ reducedMotion }) => {
      this.isStill = reducedMotion;
      this.view.twinkle = reducedMotion ? 0 : 1;
      for (const system of drawn) system.setStill(reducedMotion);
    });
    this.onEnd(() => {
      stopWatching();
      menu.close();
    });

    if (save.endingOpen || isTripOver(PLANETS, save)) this.revealSecret(systems, map);
    this.reveal();
  }

  override update(_time: number, delta: number): void {
    // The far stars drift by very slowly, unless everything should be still.
    if (!this.isStill) this.view.scroll.x += STAR_MAP.driftSpeed * this.secondsOf(delta);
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

  private revealSecret(systems: readonly SystemSpot[], map: MapMenu): void {
    const { audio, save } = this.app;
    const spot = quietSpot(systems);
    const onShown = (): void => map.showSecret(spot, STAR_MAP.secretDarkRadius, save.endingSeen);
    if (save.endingSeen) {
      placeSecret(this.view, spot);
      onShown();
      return;
    }
    discoverSecret(this, audio, this.view, spot, this.isStill, {
      setHushed: (isHushed) => map.setHushed(isHushed),
      onShown,
    });
  }
}
