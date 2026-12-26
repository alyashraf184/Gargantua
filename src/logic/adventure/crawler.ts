import { CRAWLER } from '../../config/adventureTuning';
import type { Stretch } from '../../data/types';
import type { Terrain } from '../terrain';
import type { Creature, CreatureNews, Prey } from './creature';

export type CrawlerMood =
  /** Asleep below the ground. */
  | 'hidden'
  /** Digging toward the steps it feels. A trail of dust gives it away. */
  | 'digging'
  /** Right below you. The ground shakes, so jump away now. */
  | 'warning'
  | 'leaping'
  /** Lying on the ground, out of breath. */
  | 'tired'
  | 'stunned'
  /** Going back below the ground. */
  | 'burrowing';

/** How deep below the ground it digs. */
const DEPTH = 26;

/** An imagined creature that feels steps through the ground and leaps out from below. */
export class Crawler implements Creature {
  readonly kind = 'crawler';
  readonly size = CRAWLER.size;
  x: number;
  y = 0;
  facing: -1 | 1 = 1;
  mood: CrawlerMood = 'hidden';
  since = 0;
  private vy = 0;
  private stunSeconds = 0;
  /** Seconds in which it does not care about steps. */
  private calmFor = 0;

  constructor(private readonly roams: Stretch) {
    this.x = this.home;
  }

  get isDangerous(): boolean {
    return this.mood === 'leaping';
  }

  get stunnedFor(): number {
    return this.mood === 'stunned' ? this.stunSeconds - this.since : 0;
  }

  /** True while it can be seen above the ground. */
  get isOut(): boolean {
    return this.mood === 'leaping' || this.mood === 'tired' || this.mood === 'stunned';
  }

  private get home(): number {
    return (this.roams.from + this.roams.to) / 2;
  }

  step(seconds: number, prey: Prey, terrain: Terrain): CreatureNews | undefined {
    this.since += seconds;
    this.calmFor = Math.max(0, this.calmFor - seconds);
    const ground = terrain.groundY(this.x);
    switch (this.mood) {
      case 'hidden':
        this.y = ground + DEPTH;
        if (!this.feels(prey, terrain)) return undefined;
        this.enter('digging');
        return 'notices';
      case 'digging':
        return this.dig(seconds, prey, terrain);
      case 'warning':
        this.y = ground + DEPTH;
        if (this.since < CRAWLER.warningSeconds) return undefined;
        this.enter('leaping');
        this.vy = -CRAWLER.leapSpeed;
        return 'strikes';
      case 'leaping':
      case 'stunned':
        return this.fall(seconds, ground);
      case 'tired':
        this.y = ground - this.size * 0.6;
        if (this.since >= CRAWLER.tiredSeconds) this.enter('burrowing');
        return undefined;
      case 'burrowing':
        this.y = ground + DEPTH * Math.min(1, this.since / CRAWLER.digSeconds);
        if (this.since < CRAWLER.digSeconds) return undefined;
        this.enter('hidden');
        this.calmFor = CRAWLER.calmSeconds;
        return 'hides';
    }
  }

  /** The pulse reaches it below the ground, too, and throws it out. */
  stun(terrain: Terrain, seconds: number): boolean {
    if (this.mood === 'hidden' || this.mood === 'stunned') return false;
    if (!this.isOut) {
      this.y = terrain.groundY(this.x) - this.size * 0.6;
      this.vy = -CRAWLER.leapSpeed * 0.45;
    }
    this.stunSeconds = seconds;
    this.enter('stunned');
    return true;
  }

  reset(): void {
    this.x = this.home;
    this.vy = 0;
    this.calmFor = CRAWLER.calmSeconds;
    this.enter('hidden');
  }

  private dig(seconds: number, prey: Prey, terrain: Terrain): CreatureNews | undefined {
    this.y = terrain.groundY(this.x) + DEPTH;
    if (!prey.isFair || !this.isInReach(prey.x)) {
      // The steps are gone. It gives up after a moment.
      if (this.since > 1) this.enter('burrowing');
      return undefined;
    }
    const way = prey.x - this.x;
    if (Math.abs(way) > 2) this.facing = way < 0 ? -1 : 1;
    const { from, to } = this.roams;
    const stepLength = Math.min(Math.abs(way), CRAWLER.digSpeed * seconds);
    this.x = Math.min(to, Math.max(from, this.x + this.facing * stepLength));
    if (!prey.isOnGround || Math.abs(prey.x - this.x) > CRAWLER.attacksWithin) return undefined;
    this.enter('warning');
    return 'warns';
  }

  private fall(seconds: number, ground: number): CreatureNews | undefined {
    const rest = ground - this.size * 0.6;
    const wasInTheAir = this.y < rest;
    this.y += this.vy * seconds + 0.5 * CRAWLER.leapGravity * seconds ** 2;
    this.vy += CRAWLER.leapGravity * seconds;
    const hasLanded = this.vy > 0 && this.y >= rest;
    if (hasLanded) {
      this.y = rest;
      this.vy = 0;
    }
    if (this.mood === 'stunned') {
      if (this.since >= this.stunSeconds) this.enter('burrowing');
    } else if (hasLanded) {
      this.enter('tired');
    }
    return hasLanded && wasInTheAir ? 'lands' : undefined;
  }

  private feels(prey: Prey, terrain: Terrain): boolean {
    const isOnTheGround = prey.isOnGround && Math.abs(terrain.groundY(prey.x) - prey.y) < 4;
    const isClose = Math.abs(prey.x - this.x) < CRAWLER.notices;
    return prey.isFair && this.calmFor === 0 && isOnTheGround && isClose && this.isInReach(prey.x);
  }

  /** It cannot follow you far beyond the end of its stretch. */
  private isInReach(x: number): boolean {
    return x > this.roams.from - CRAWLER.attacksWithin && x < this.roams.to + CRAWLER.attacksWithin;
  }

  private enter(mood: CrawlerMood): void {
    this.mood = mood;
    this.since = 0;
  }
}
