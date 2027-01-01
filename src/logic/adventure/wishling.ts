import { WISHLING } from '../../config/adventureTuning';
import type { Stretch } from '../../data/types';
import { clamp01 } from '../ease';
import type { Terrain } from '../terrain';
import type { Creature, CreatureNews, Prey } from './creature';

export type WishlingMood =
  /** It stands in the ground like a flower, and sleeps. Everybody can see it. */
  | 'rooted'
  /** It has heard you. It opens its eyes, and pulls its feet out of the ground. */
  | 'waking'
  /** On short legs to you, slower than anybody walks. */
  | 'toddling'
  /** So happy to see you that it takes a deep breath. Step back now! */
  | 'swelling'
  /** All its prickly seeds fly in every direction. */
  | 'bursting'
  /** Without a single seed, and a bit ashamed. It does nothing at all. */
  | 'bald'
  /** Back into the ground. */
  | 'settling'
  /** A pulse has blown its seeds away softly. They hang in the air for a while, and you can catch one. */
  | 'stunned'
  /** And from then on, it likes you. It never bursts again. */
  | 'friend';

/** In these moods, it is after you. */
const AFTER_YOU: ReadonlySet<WishlingMood> = new Set(['toddling', 'swelling', 'bursting']);

/**
 * An imagined creature: a dandelion on two feet. It only wants a hug, but it is much too happy
 * about it. Nothing about it is sudden: you see it from far away, it wakes up slowly, it walks
 * slowly, and it takes a long breath before it hurts.
 */
export class Wishling implements Creature {
  readonly kind = 'wishling';
  x: number;
  /** The middle of its head. */
  y = 0;
  facing: -1 | 1 = 1;
  mood: WishlingMood = 'rooted';
  since = 0;
  /** How many of its seeds are there, from 0 to 1. They grow back. */
  fluff = 1;
  isFriend = false;
  private stunSeconds = 0;
  /** Seconds in which it does not care about anybody. */
  private calmFor = 0;
  /** For how long it has been on its way. */
  private walked = 0;

  constructor(
    private readonly roams: Stretch,
    private readonly home = (roams.from + roams.to) / 2,
  ) {
    this.x = home;
  }

  /** While the seeds fly, it is as big as they reach. */
  get size(): number {
    return this.mood === 'bursting' ? WISHLING.burstReach : WISHLING.size;
  }

  get isDangerous(): boolean {
    return this.mood === 'bursting';
  }

  get stunnedFor(): number {
    return this.mood === 'stunned' ? Math.max(0, this.stunSeconds - this.since) : 0;
  }

  /** Are there seeds in the air above it that somebody can catch? */
  get hasSeedsInTheAir(): boolean {
    return this.mood === 'stunned';
  }

  get isHunting(): boolean {
    return AFTER_YOU.has(this.mood);
  }

  /** How much it has swollen, from 0 to 1. */
  get breath(): number {
    return this.mood === 'swelling' ? clamp01(this.since / WISHLING.swellSeconds) : 0;
  }

  step(seconds: number, prey: Prey, terrain: Terrain): CreatureNews | undefined {
    this.since += seconds;
    this.calmFor = Math.max(0, this.calmFor - seconds);
    const isGrowing = this.mood === 'rooted' || this.mood === 'friend';
    if (isGrowing) this.fluff = Math.min(1, this.fluff + seconds / WISHLING.regrowSeconds);
    const news = this.act(seconds, prey, terrain);
    this.y = terrain.groundY(this.x) - WISHLING.height;
    return news;
  }

  /** The pulse blows all its seeds away. Without seeds, there is nothing to blow away. */
  stun(_terrain: Terrain, seconds: number): boolean {
    if (this.mood === 'stunned' || this.mood === 'bald' || this.fluff < WISHLING.enoughFluff) return false;
    this.stunSeconds = Math.max(seconds, WISHLING.seedsFor);
    this.isFriend = true;
    this.fluff = 0;
    this.enter('stunned');
    return true;
  }

  reset(): void {
    this.x = this.home;
    this.fluff = 1;
    this.calmFor = WISHLING.calmSeconds;
    this.enter(this.isFriend ? 'friend' : 'rooted');
  }

  private act(seconds: number, prey: Prey, terrain: Terrain): CreatureNews | undefined {
    switch (this.mood) {
      case 'rooted':
        if (this.calmFor > 0 || this.fluff < 1 || !this.hears(prey, terrain)) return undefined;
        this.look(prey.x);
        this.enter('waking');
        return 'notices';
      case 'waking':
        this.look(prey.x);
        if (this.since < WISHLING.wakingSeconds) return undefined;
        this.walked = 0;
        this.enter(prey.isFair ? 'toddling' : 'settling');
        return undefined;
      case 'toddling':
        return this.toddle(seconds, prey);
      case 'swelling':
        // It has changed its mind, because somebody is busy with something else.
        if (!prey.isFair) {
          this.enter('settling');
          return undefined;
        }
        if (this.since < WISHLING.swellSeconds) return undefined;
        this.fluff = 0;
        this.enter('bursting');
        return 'strikes';
      case 'bursting':
        if (this.since >= WISHLING.burstSeconds) this.enter('bald');
        return undefined;
      case 'bald':
        if (this.since >= WISHLING.baldSeconds) this.enter('settling');
        return undefined;
      case 'settling':
        if (this.since < WISHLING.settleSeconds) return undefined;
        this.calmFor = WISHLING.calmSeconds;
        this.enter('rooted');
        return 'hides';
      case 'stunned':
        if (this.since >= this.stunSeconds) this.enter('friend');
        return undefined;
      case 'friend':
        if (Math.abs(prey.x - this.x) < WISHLING.notices) this.look(prey.x);
        return undefined;
    }
  }

  private toddle(seconds: number, prey: Prey): CreatureNews | undefined {
    this.walked += seconds;
    const way = prey.x - this.x;
    const isGone = !prey.isFair || Math.abs(way) > WISHLING.givesUpBeyond || this.walked > WISHLING.givesUpAfter;
    if (isGone) {
      this.enter('settling');
      return undefined;
    }
    this.look(prey.x);
    const { from, to } = this.roams;
    const stepLength = Math.min(Math.abs(way), WISHLING.speed * seconds);
    this.x = Math.min(to, Math.max(from, this.x + this.facing * stepLength));
    const isHere = Math.abs(way) < WISHLING.swellsWithin && Math.abs(prey.y - this.y) < WISHLING.height * 2.4;
    if (!isHere) return undefined;
    this.enter('swelling');
    return 'warns';
  }

  /** Only steps on its own piece of ground. */
  private hears(prey: Prey, terrain: Terrain): boolean {
    const isOnTheGround = prey.isOnGround && Math.abs(terrain.groundY(prey.x) - prey.y) < 4;
    const isClose = Math.abs(prey.x - this.x) < WISHLING.notices;
    const isAtHome = prey.x > this.roams.from - WISHLING.swellsWithin && prey.x < this.roams.to + WISHLING.swellsWithin;
    return prey.isFair && isOnTheGround && isClose && isAtHome;
  }

  private look(x: number): void {
    if (Math.abs(x - this.x) > 3) this.facing = x < this.x ? -1 : 1;
  }

  private enter(mood: WishlingMood): void {
    this.mood = mood;
    this.since = 0;
  }
}
