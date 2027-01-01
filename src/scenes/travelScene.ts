import { TRAVEL } from '../config/tuning';
import { planetById, systemOf } from '../data/planets';
import { flightGoal } from '../logic/goal';
import { crossfade } from '../space/crossfade';
import { TravelPicture } from '../space/travelPicture';
import '../styles/travel.css';
import { onAnyKey } from '../ui/anyKey';
import { el } from '../ui/dom';
import { GoalBar } from '../ui/goalBar';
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
    const lightYears = Math.round(systemOf(planet).distanceLightYears.value);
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
        el('p', { className: 'travel__fact', text: `Light from Earth needs about ${lightYears} years to get there.` }),
        el('p', { className: 'travel__hint', text: 'Press any key or click to skip' }),
      ),
      { onEscape: skip, onKey: onAnyKey(skip) },
    );
    const goal = new GoalBar(ui);
    goal.set({ ...flightGoal(planet, this.app.save.steps), isSoft: true });
    this.onEnd(() => {
      goal.destroy();
      menu.close();
      // Somebody in a hurry should not hear the flight during the landing.
      audio.hush('travel');
    });
    this.reveal();
  }

  override update(_time: number, delta: number): void {
    this.elapsed += this.secondsOf(delta);
    this.moving?.show(Math.min(1, this.elapsed / TRAVEL.seconds));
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
