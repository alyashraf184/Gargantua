import { LEAPER } from '../../config/adventureTuning';
import type { Stretch } from '../../data/types';
import type { Terrain } from '../terrain';
import type { Creature, CreatureNews, Prey } from './creature';

export type LeaperMood =
  /** Below the surface. */
  | 'hidden'
  /** Bubbles rise. It is about to jump out. */
  | 'warning'
  | 'leaping'
  /** It floats on its back until it can see straight again. */
  | 'stunned';

/** An imagined creature that lives in lava and jumps out of it like a fish. */
export class Leaper implements Creature {
  readonly kind = 'leaper';
  readonly size = LEAPER.size;
  readonly x: number;
  y: number;
  readonly facing = 1;
  mood: LeaperMood = 'hidden';
  since = 0;
  private vy = 0;
  private stunSeconds = 0;
  private calmFor = 0;

  /** @param pool the lava it lives in, and the height of its surface */
  constructor(private readonly pool: Stretch & { y: number }) {
    this.x = (pool.from + pool.to) / 2;
    this.y = this.home;
  }

  get isDangerous(): boolean {
    return this.mood === 'leaping';
  }

  get stunnedFor(): number {
    return this.mood === 'stunned' ? this.stunSeconds - this.since : 0;
  }

  /** Height of the lava it lives below. */
  get surface(): number {
    return this.pool.y;
  }

  private get home(): number {
    return this.pool.y + this.size;
  }

  step(seconds: number, prey: Prey): CreatureNews | undefined {
    this.since += seconds;
    this.calmFor = Math.max(0, this.calmFor - seconds);
    switch (this.mood) {
      case 'hidden':
        if (this.calmFor > 0 || !prey.isFair || Math.abs(prey.x - this.x) > LEAPER.notices) return undefined;
        this.enter('warning');
        return 'warns';
      case 'warning':
        if (this.since < LEAPER.warningSeconds) return undefined;
        this.vy = -LEAPER.leapSpeed;
        this.enter('leaping');
        return 'strikes';
      case 'leaping':
        this.y += this.vy * seconds;
        this.vy += LEAPER.gravity * seconds;
        if (this.y < this.home || this.vy < 0) return undefined;
        this.hide();
        return 'hides';
      case 'stunned':
        // It drops back and floats.
        this.vy = Math.min(LEAPER.leapSpeed, this.vy + LEAPER.gravity * seconds);
        this.y = Math.min(this.pool.y - this.size * 0.3, this.y + this.vy * seconds);
        if (this.since >= this.stunSeconds) this.hide();
        return undefined;
    }
  }

  stun(_terrain: Terrain, seconds: number): boolean {
    if (this.mood === 'stunned' || this.mood === 'hidden') return false;
    this.vy = 0;
    this.stunSeconds = seconds;
    this.enter('stunned');
    return true;
  }

  reset(): void {
    this.hide();
  }

  private hide(): void {
    this.y = this.home;
    this.vy = 0;
    this.calmFor = LEAPER.calmSeconds;
    this.enter('hidden');
  }

  private enter(mood: LeaperMood): void {
    this.mood = mood;
    this.since = 0;
  }
}
