import { TRAVEL } from '../config/tuning';
import { planetById } from '../data/planets';
import { crossfade } from '../space/crossfade';
import { TravelPicture } from '../space/travelPicture';
import '../styles/travel.css';
import { el } from '../ui/dom';
import { BaseScene, SCENES } from './baseScene';
import type { SurfaceData } from './surfaceScene';

/** The short flight from the star map to a planet. Any key or click skips it. */
export class TravelScene extends BaseScene {
  private elapsed = 0;
  private wantsToArrive = false;
  private trip: SurfaceData = { planetId: '' };
  /** Missing when the picture should stand still. */
  private moving: TravelPicture | undefined;

  constructor() {
    super(SCENES.travel);
  }

  create(data: SurfaceData): void {
    const { audio, settings, ui } = this.app;
    const isStill = settings.values.reducedMotion;
    const planet = planetById(data.planetId);
    this.trip = data;
    this.elapsed = 0;
    this.wantsToArrive = false;
    audio.setAmbience('space');
    audio.play('travel');

    const picture = new TravelPicture(this, planet, isStill);
    this.moving = isStill ? undefined : picture;
    if (isStill) this.showTwoStills(picture);

    const skip = (): void => {
      this.wantsToArrive = true;
    };
    const menu = ui.openMenu(
      el(
        'section',
        { className: 'travel', attributes: { 'aria-label': 'Traveling' }, onClick: skip },
        el('p', { className: 'travel__goal', text: `On the way to ${planet.name}` }),
        el('p', { className: 'travel__hint', text: 'Press any key or click to skip' }),
      ),
      {
        onEscape: skip,
        onKey: () => {
          skip();
          return true;
        },
      },
    );
    this.onEnd(() => {
      menu.close();
      picture.dispose(this);
    });
    this.reveal();
  }

  override update(_time: number, delta: number): void {
    this.elapsed += delta / 1000;
    this.moving?.show(Math.min(1, this.elapsed / TRAVEL.seconds));
    // goTo() does nothing until the screen has fully opened, so keep asking.
    if (this.wantsToArrive || this.elapsed >= TRAVEL.seconds) {
      this.goTo(SCENES.landing, this.trip);
    }
  }

  /** Reduced motion: one picture of leaving, one of arriving, and a slow fade. */
  private showTwoStills(picture: TravelPicture): void {
    picture.show(0.04);
    this.time.delayedCall(TRAVEL.seconds * 250, () => {
      crossfade(this, TRAVEL.seconds * 0.4, () => picture.show(1));
    });
  }
}
