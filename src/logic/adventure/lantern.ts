import { LANTERN } from '../../config/adventureTuning';
import type { Terrain } from '../terrain';
import type { Creature, CreatureNews, Prey } from './creature';

export type LanternMood =
  /** Swimming up with slow, soft strokes. */
  | 'rising'
  /** Sinking down like a leaf. */
  | 'sinking'
  | 'stunned';

/** An imagined jelly with a light inside. It floats up and down, and it stings. */
export class Lantern implements Creature {
  readonly kind = 'lantern';
  readonly size = LANTERN.size;
  x: number;
  y: number;
  readonly facing = 1;
  mood: LanternMood = 'sinking';
  since = 0;
  private age = 0;
  private stunSeconds = 0;

  /** @param home the middle of its way, and how far up and down it goes from there */
  constructor(private readonly home: { x: number; y: number; range: number }) {
    this.x = home.x;
    this.y = home.y;
  }

  get isDangerous(): boolean {
    return this.mood !== 'stunned';
  }

  get stunnedFor(): number {
    return this.mood === 'stunned' ? this.stunSeconds - this.since : 0;
  }

  /** How far its umbrella is closed right now, from 0 to 1. Every stroke pushes it up a bit. */
  get stroke(): number {
    return this.mood === 'rising' ? Math.max(0, Math.sin(this.since * LANTERN.strokesPerSecond * Math.PI * 2)) : 0;
  }

  step(seconds: number, _prey: Prey, _terrain: Terrain): CreatureNews | undefined {
    this.since += seconds;
    const { x, y, range } = this.home;
    if (this.mood === 'stunned') {
      this.y = Math.min(y + range, this.y + LANTERN.sinkSpeed * seconds);
      if (this.since >= this.stunSeconds) this.enter('rising');
      return undefined;
    }
    this.age += seconds;
    this.x = x + Math.sin(this.age * LANTERN.swayPace) * LANTERN.sway;
    if (this.mood === 'sinking') {
      this.y += LANTERN.sinkSpeed * seconds;
      if (this.y >= y + range) this.enter('rising');
    } else {
      this.y -= LANTERN.riseSpeed * (0.4 + 1.2 * this.stroke) * seconds;
      if (this.y <= y - range) this.enter('sinking');
    }
    return undefined;
  }

  stun(_terrain: Terrain, seconds: number): boolean {
    if (this.mood === 'stunned') return false;
    this.stunSeconds = seconds;
    this.enter('stunned');
    return true;
  }

  reset(): void {
    this.x = this.home.x;
    this.y = this.home.y;
    this.age = 0;
    this.enter('sinking');
  }

  private enter(mood: LanternMood): void {
    this.mood = mood;
    this.since = 0;
  }
}
