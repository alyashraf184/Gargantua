import { planetById, systemOf } from '../data/planets';
import { PASS_TIMES, WARP, type WarpEnd } from '../logic/warp';
import { crossfade } from '../space/crossfade';
import { WarpView } from '../space/warp/warpView';
import '../styles/travel.css';
import { onAnyKey } from '../ui/anyKey';
import { el } from '../ui/dom';
import { BaseScene, SCENES } from './baseScene';
import type { SurfaceData } from './surfaceScene';

export interface TravelData extends SurfaceData {
  /** You fly the last part yourself. So the warp ends far out, where the rocks are. */
  isPilot?: boolean;
  /** You have been out here already, and the autopilot takes over. Then the flight is short. */
  isShort?: boolean;
}

/** What you hear, and when. In seconds. */
const SOUNDS = [
  { at: 0, play: 'warp-charge', rumbles: 0.15 },
  { at: WARP.jump, play: 'warp-jump', rumbles: 1 },
  ...PASS_TIMES.map((at) => ({ at: at - 0.28, play: 'warp-pass', rumbles: 0.3 }) as const),
  { at: WARP.exit - 0.12, play: 'warp-exit', rumbles: 0.8 },
] as const;
/** The line about the light is there in the quiet middle of the flight. */
const WORDS = { from: WARP.jump + 0.9, to: WARP.exit - 0.5 };
/** Reduced motion: how long each of the two pictures stays. In seconds. */
const STILLS = { leaving: 0.9, fade: 1.2, all: 4.4 };

/** The flight from the star map to a planet, at warp speed. Any key or click skips it. */
export class TravelScene extends BaseScene {
  private age = 0;
  private wantsToArrive = false;
  private trip: TravelData = { planetId: '' };
  private end: WarpEnd = 'planet';
  private view!: WarpView;
  private words!: HTMLElement;
  private isStill = false;

  constructor() {
    super(SCENES.travel);
  }

  create(data: TravelData): void {
    const { audio, settings, ui } = this.app;
    const planet = planetById(data.planetId);
    const lightYears = Math.round(systemOf(planet).distanceLightYears.value);
    this.isStill = settings.values.reducedMotion;
    this.trip = data;
    this.end = data.isPilot ? 'outskirts' : 'planet';
    this.age = data.isShort && !this.isStill ? WARP.shortFrom : 0;
    this.wantsToArrive = false;
    audio.setAmbience('space');

    this.view = new WarpView(this, planet, this.end, this.isStill);
    this.view.show(this.age);
    if (this.isStill) this.showTwoStills();

    const skip = (): void => {
      this.wantsToArrive = true;
    };
    this.words = el('p', { className: 'travel__fact', text: `Light from Earth needs about ${lightYears} years to get there.` });
    const menu = ui.openMenu(
      el(
        'section',
        { className: 'travel', attributes: { 'aria-label': 'Traveling' }, onClick: skip },
        this.words,
        el('p', { className: 'travel__hint', text: 'Press any key to skip' }),
      ),
      { onEscape: skip, onKey: onAnyKey(skip) },
    );
    this.onEnd(() => {
      menu.close();
      this.view.dispose();
      // Somebody in a hurry should not hear the flight during the landing.
      for (const { play } of SOUNDS) audio.hush(play);
    });
    this.reveal();
  }

  override update(_time: number, delta: number): void {
    const before = this.age;
    this.age += this.secondsOf(delta);
    const { age, isStill } = this;
    const { audio, pad } = this.app;
    if (!isStill) {
      this.view.show(age);
      for (const { at, play, rumbles } of SOUNDS) {
        if (at < before || at >= age) continue;
        audio.play(play);
        pad.rumble(rumbles, 0.25);
      }
    }
    this.words.classList.toggle('travel__fact--on', isStill || (age > WORDS.from && age < WORDS.to));
    if (this.wantsToArrive || age >= (isStill ? STILLS.all : WARP.seconds[this.end])) this.arrive();
  }

  private arrive(): void {
    const { isPilot, planetId } = this.trip;
    this.goTo(isPilot ? SCENES.flight : SCENES.landing, { planetId } satisfies SurfaceData);
  }

  /** Reduced motion: one picture of leaving, one of arriving, and a slow fade. */
  private showTwoStills(): void {
    this.view.show(0.4);
    this.time.delayedCall(STILLS.leaving * 1000, () => {
      crossfade(this, STILLS.fade, () => this.view.show(WARP.seconds[this.end]));
    });
  }
}
