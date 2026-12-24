import { RECIPES, type Moment } from './effectRecipes';
import type { Sound } from './gameAudio';
import type { Studio } from './studio';
import { Voice, type Outlets, type Placement } from './voice';

/** How loud each sound is. Change the balance between sounds here. */
const LOUDNESS: Readonly<Record<Sound, number>> = {
  click: 0.36,
  open: 0.26,
  close: 0.26,
  step: 0.71,
  jump: 0.67,
  land: 0.53,
  'scan-done': 0.43,
  'planet-complete': 0.53,
  'reality-on': 0.83,
  'reality-off': 0.88,
  'suit-warning': 0.43,
  'back-to-ship': 0.47,
  travel: 0.38,
  touchdown: 0.48,
  bump: 0.49,
  'star-map-secret': 0.13,
  'name-appears': 0.33,
};

/** The same sound twice at the same moment is only louder, not better. */
const SHORTEST_GAP = 0.05;

/** Plays the short sounds. */
export class EffectPlayer {
  private readonly lastPlayed = new Map<Sound, number>();

  constructor(
    private readonly studio: Studio,
    private readonly outlets: Outlets,
  ) {}

  play(sound: Sound, moment: Moment): void {
    const now = this.studio.context.currentTime;
    if (now - (this.lastPlayed.get(sound) ?? -Infinity) < SHORTEST_GAP) return;
    this.lastPlayed.set(sound, now);
    const begin = (placement?: Placement): Voice =>
      new Voice(this.studio, this.outlets, { ...placement, gain: LOUDNESS[sound] });
    RECIPES[sound](begin, moment);
  }
}
