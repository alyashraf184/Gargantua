import { SKATER } from '../../config/adventureTuning';
import type { Stretch } from '../../data/types';
import type { Terrain } from '../terrain';
import type { Creature, CreatureNews, Prey } from './creature';

export type SkaterMood =
  /** Strolling up and down. */
  | 'strolling'
  /** It has seen you, and scrapes the ice with its foot. */
  | 'aiming'
  /** Rolled up and sliding. Jump over it. */
  | 'sliding'
  /** It slid too far and has to find its feet again. */
  | 'tired'
  | 'stunned';

/** An imagined creature that rolls up and slides across the ice like a curling stone. */
export class Skater implements Creature {
  readonly kind = 'skater';
  readonly size = SKATER.size;
  x: number;
  y = 0;
  facing: -1 | 1 = 1;
  mood: SkaterMood = 'strolling';
  since = 0;
  /** How far it has rolled, for the picture. */
  rolled = 0;
  private speed = 0;
  private stunSeconds = 0;
  private calmFor = 0;

  constructor(private readonly roams: Stretch) {
    this.x = this.home;
  }

  get isDangerous(): boolean {
    return this.mood === 'sliding' && this.speed > SKATER.harmlessBelow;
  }

  get stunnedFor(): number {
    return this.mood === 'stunned' ? this.stunSeconds - this.since : 0;
  }

  private get home(): number {
    return (this.roams.from + this.roams.to) / 2;
  }

  step(seconds: number, prey: Prey, terrain: Terrain): CreatureNews | undefined {
    this.since += seconds;
    this.calmFor = Math.max(0, this.calmFor - seconds);
    const news = this.act(seconds, prey);
    this.y = terrain.groundY(this.x) - this.size;
    return news;
  }

  private act(seconds: number, prey: Prey): CreatureNews | undefined {
    switch (this.mood) {
      case 'strolling':
        this.move(SKATER.strollSpeed * seconds);
        if (this.calmFor > 0 || !this.sees(prey)) return undefined;
        this.facing = prey.x < this.x ? -1 : 1;
        this.enter('aiming');
        return 'warns';
      case 'aiming':
        if (!prey.isFair) {
          this.enter('strolling');
          return undefined;
        }
        if (this.since < SKATER.aimSeconds) return undefined;
        this.speed = SKATER.slideSpeed;
        this.enter('sliding');
        return 'strikes';
      case 'sliding':
        this.move(this.speed * seconds);
        this.rolled += (this.facing * this.speed * seconds) / this.size;
        this.speed -= SKATER.friction * seconds;
        if (this.speed > 0) return undefined;
        this.enter('tired');
        return 'lands';
      case 'tired':
        if (this.since >= SKATER.tiredSeconds) this.rest();
        return undefined;
      case 'stunned':
        if (this.since >= this.stunSeconds) this.rest();
        return undefined;
    }
  }

  stun(_terrain: Terrain, seconds: number): boolean {
    if (this.mood === 'stunned') return false;
    this.stunSeconds = seconds;
    this.enter('stunned');
    return true;
  }

  reset(): void {
    this.x = this.home;
    this.rest();
  }

  private rest(): void {
    this.rolled = 0;
    this.calmFor = SKATER.calmSeconds;
    this.enter('strolling');
  }

  /** It turns around at the ends of its stretch, also while it slides. */
  private move(distance: number): void {
    const { from, to } = this.roams;
    this.x += this.facing * distance;
    if (this.x > from && this.x < to) return;
    this.x = Math.min(to, Math.max(from, this.x));
    this.facing = this.x === to ? -1 : 1;
  }

  private sees({ x, y, isFair }: Prey): boolean {
    const { from, to } = this.roams;
    const isOnItsGround = x > from - 60 && x < to + 60 && Math.abs(y - this.size - this.y) < SKATER.notices.upAndDown;
    return isFair && isOnItsGround && Math.abs(x - this.x) < SKATER.notices.across;
  }

  private enter(mood: SkaterMood): void {
    this.mood = mood;
    this.since = 0;
  }
}
