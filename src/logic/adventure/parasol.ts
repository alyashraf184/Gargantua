import { PARASOL } from '../../config/adventureTuning';
import type { Stretch } from '../../data/types';
import type { Terrain } from '../terrain';
import type { Creature, CreatureNews, Prey } from './creature';

export type ParasolMood =
  /** Walking from one end of its stretch to the other. */
  | 'strolling'
  /** Standing still at an end, before it turns around. */
  | 'resting'
  /** A pulse has scared it, so it has closed its hat. */
  | 'stunned';

/**
 * An imagined giant with a hat like a parasol. It hurts nobody, and whoever walks
 * below it walks in the shade.
 */
export class Parasol implements Creature {
  readonly kind = 'parasol';
  readonly size = PARASOL.size;
  readonly isDangerous = false;
  x: number;
  /** The middle of its hat. */
  y = 0;
  facing: -1 | 1 = 1;
  mood: ParasolMood = 'strolling';
  since = 0;
  /** How far its hat is open, from 0 to 1. */
  openness = 1;
  private stunSeconds = 0;

  /**
   * @param lean how many pixels the light moves to the side while it falls one
   *   pixel. The shade of a hat is not exactly below it.
   */
  constructor(
    private readonly roams: Stretch,
    private readonly lean: number,
  ) {
    this.x = this.home;
  }

  get stunnedFor(): number {
    return this.mood === 'stunned' ? this.stunSeconds - this.since : 0;
  }

  /** The dark stretch at this height. Undefined while its hat is closed. */
  shadeAt(y: number): Stretch | undefined {
    if (this.openness < PARASOL.shadeFrom || y < this.y) return undefined;
    const middle = this.x + (y - this.y) * this.lean;
    return { from: middle - PARASOL.hat / 2, to: middle + PARASOL.hat / 2 };
  }

  step(seconds: number, _prey: Prey, terrain: Terrain): CreatureNews | undefined {
    this.since += seconds;
    const change = seconds / PARASOL.foldSeconds;
    this.openness = Math.min(1, Math.max(0, this.openness + (this.mood === 'stunned' ? -change : change)));
    if (this.mood === 'strolling') this.stroll(seconds);
    else if (this.mood === 'resting' && this.since >= PARASOL.restSeconds) {
      this.facing = this.facing === 1 ? -1 : 1;
      this.enter('strolling');
    } else if (this.mood === 'stunned' && this.since >= this.stunSeconds) this.enter('strolling');
    this.y = terrain.groundY(this.x) - PARASOL.height;
    return undefined;
  }

  stun(_terrain: Terrain, seconds: number): boolean {
    if (this.mood === 'stunned') return false;
    this.stunSeconds = seconds;
    this.enter('stunned');
    return true;
  }

  reset(): void {
    this.x = this.home;
    this.facing = 1;
    this.openness = 1;
    this.enter('strolling');
  }

  private get home(): number {
    return (this.roams.from + this.roams.to) / 2;
  }

  private stroll(seconds: number): void {
    const { from, to } = this.roams;
    this.x = Math.min(to, Math.max(from, this.x + this.facing * PARASOL.speed * seconds));
    if (this.x === (this.facing === 1 ? to : from)) this.enter('resting');
  }

  private enter(mood: ParasolMood): void {
    this.mood = mood;
    this.since = 0;
  }
}
