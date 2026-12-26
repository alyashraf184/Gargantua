import { TUMBLER } from '../../config/adventureTuning';
import type { Stretch } from '../../data/types';
import type { Terrain } from '../terrain';
import type { Creature, CreatureNews, Prey } from './creature';
import type { Winds } from './winds';

export type TumblerMood =
  /** Looking around with its spikes in the wind. */
  | 'sitting'
  /** A gust is coming. It rolls itself up. */
  | 'curling'
  /** The storm carries it along. Jump over it! */
  | 'rolling'
  /** On its way back to where it started. */
  | 'trotting'
  | 'stunned';

/** An imagined creature that loves storms. It rolls itself up, and away it goes. */
export class Tumbler implements Creature {
  readonly kind = 'tumbler';
  readonly size = TUMBLER.size;
  x: number;
  y = 0;
  facing: -1 | 1 = 1;
  mood: TumblerMood = 'sitting';
  since = 0;
  /** How far it has rolled, for the picture. */
  rolled = 0;
  private speed = 0;
  private stunSeconds = 0;

  constructor(
    private readonly roams: Stretch,
    private readonly winds: Winds,
  ) {
    this.x = this.home;
  }

  get isDangerous(): boolean {
    return this.mood === 'rolling' && this.speed > TUMBLER.harmlessBelow;
  }

  get stunnedFor(): number {
    return this.mood === 'stunned' ? this.stunSeconds - this.since : 0;
  }

  /** Storms blow to the right. So this is where the next one can carry it the farthest. */
  private get home(): number {
    return this.roams.from;
  }

  step(seconds: number, _prey: Prey, terrain: Terrain): CreatureNews | undefined {
    this.since += seconds;
    const news = this.act(seconds);
    this.y = terrain.groundY(this.x) - this.size;
    return news;
  }

  private act(seconds: number): CreatureNews | undefined {
    const { winds } = this;
    switch (this.mood) {
      case 'sitting':
      case 'trotting':
        if (winds.isStormy || winds.storm?.stage === 'warning') {
          this.enter('curling');
          return 'warns';
        }
        if (this.mood === 'trotting') this.trot(TUMBLER.trotSpeed * seconds);
        return undefined;
      case 'curling':
        if (this.since < TUMBLER.curlSeconds) return undefined;
        if (!winds.isStormy) {
          if (winds.storm?.stage === 'quiet') this.enter('trotting');
          return undefined;
        }
        this.enter('rolling');
        return 'strikes';
      case 'rolling':
        this.roll(seconds);
        if (this.speed > 0 || winds.isStormy) return undefined;
        this.enter('trotting');
        return 'lands';
      case 'stunned':
        if (this.since >= this.stunSeconds) this.enter('trotting');
        return undefined;
    }
  }

  stun(_terrain: Terrain, seconds: number): boolean {
    if (this.mood === 'stunned') return false;
    this.stunSeconds = seconds;
    this.speed = 0;
    this.enter('stunned');
    return true;
  }

  reset(): void {
    this.x = this.home;
    this.speed = 0;
    this.rolled = 0;
    this.facing = 1;
    this.enter('sitting');
  }

  /** As fast as the storm wants, until something stops it at the end of its stretch. */
  private roll(seconds: number): void {
    const change = TUMBLER.power * seconds;
    this.facing = 1;
    this.speed = this.winds.isStormy
      ? Math.min(TUMBLER.rollSpeed, this.speed + change)
      : Math.max(0, this.speed - change);
    this.x += this.speed * seconds;
    this.rolled += (this.speed * seconds) / this.size;
    if (this.x < this.roams.to) return;
    this.x = this.roams.to;
    this.speed = 0;
  }

  private trot(distance: number): void {
    this.x = Math.max(this.home, this.x - distance);
    const isHome = this.x === this.home;
    this.facing = isHome ? 1 : -1;
    if (isHome) this.enter('sitting');
  }

  private enter(mood: TumblerMood): void {
    this.mood = mood;
    this.since = 0;
  }
}
