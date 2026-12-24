import { STAR_MAP } from '../config/tuning';
import { PLANETS, SYSTEMS } from '../data/planets';
import { isEndingUnlocked } from '../logic/progress';
import { layoutSystem, quietSpot, type SystemSpot } from '../logic/starMapLayout';
import { bonusPages } from '../space/bonusPage';
import { addDeepField, DeepFieldView } from '../space/deepField';
import { MapMenu } from '../space/mapMenu';
import { discoverSecret, placeSecret } from '../space/secret';
import { SystemView } from '../space/systemView';
import '../styles/star-map.css';
import { openLogbook } from '../ui/logbook';
import { openSettings } from '../ui/settingsWindow';
import { BaseScene, SCENES } from './baseScene';

/** Pick where to go. Everything here is built from data/planets.ts. */
export class StarMapScene extends BaseScene {
  private view = new DeepFieldView();
  private isStill = false;

  constructor() {
    super(SCENES.starMap);
  }

  create(): void {
    const { audio, save, settings, ui } = this.app;
    audio.setAmbience('space');

    this.view = new DeepFieldView();
    Object.assign(this.view.scroll, STAR_MAP.skyStart);
    addDeepField(this, this.view);

    const systems = SYSTEMS.map((system) => layoutSystem(system, PLANETS));
    const drawn = systems.map((system) => new SystemView(this, system));

    const map = new MapMenu(systems, save.scans, {
      onChoose: (planet) => drawn.forEach((system) => system.choose(planet?.id)),
      onTravel: (planet) => {
        audio.play('click');
        this.goTo(SCENES.travel, { planetId: planet.id });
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
        });
      },
      onBack: () => this.goTo(SCENES.title),
    });
    const menu = ui.openMenu(map.element, {
      onEscape: () => this.goTo(SCENES.title),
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

    if (isEndingUnlocked(PLANETS, save.scans)) this.revealSecret(systems, map);
    this.reveal();
  }

  override update(_time: number, delta: number): void {
    // The far stars drift by very slowly, unless everything should be still.
    if (!this.isStill) this.view.scroll.x += STAR_MAP.driftSpeed * this.secondsOf(delta);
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
