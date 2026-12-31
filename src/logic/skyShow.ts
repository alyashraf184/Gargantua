import { SKY_SHOW } from '../config/tuning';
import type { GrandSky } from '../data/types';
import { clamp01, ramp } from './ease';

/** A planet moves across the star, or it rains stars. */
export type ShowKind = 'crossing' | 'shower';

/** What the sky needs to know about the ground. */
export interface Below {
  /** Nothing dangerous is going on, and nobody talks. Only then does a show begin. */
  isCalm: boolean;
  /** Somebody has to run. Then even a show that has begun ends quickly. */
  isInDanger: boolean;
  /** The star stands high enough to see all of it. */
  isStarHigh: boolean;
}

const LENGTHS: Readonly<Record<ShowKind, number>> = {
  crossing: SKY_SHOW.crossing.seconds,
  shower: SKY_SHOW.shower.seconds,
};

/** The big moments of the sky: when they come, and how far each one has got. */
export class SkyShow {
  kind: ShowKind | undefined;
  /** Seconds since it began. */
  age = 0;
  /** How often each of them was here on this visit. */
  readonly seen: Record<ShowKind, number> = { crossing: 0, shower: 0 };
  private wait: number;
  /** Seconds since the last danger or message. */
  private calmFor = 0;
  /** Goes down to 0 if a show has to end early. */
  private rest = 1;

  constructor(private readonly plan: GrandSky) {
    this.wait = plan.first;
  }

  /** How dark it is, from 0 to 1. It never changes suddenly. */
  get dusk(): number {
    if (!this.kind) return 0;
    const { fadeIn, fadeOut, darkness } = SKY_SHOW[this.kind];
    const length = LENGTHS[this.kind];
    return darkness * ramp(this.age, 0, fadeIn) * (1 - ramp(this.age, length - fadeOut, length)) * this.rest;
  }

  /** Which of the planets takes its turn: the first one, then the next, and so on. */
  get crosser(): string {
    const { crossing } = this.plan;
    return crossing[Math.max(0, this.seen.crossing - 1) % crossing.length];
  }

  /**
   * Where that planet is: 0 is the middle of the star, and -1 and 1 are its
   * beginning and its end. Undefined while nobody is on the way.
   */
  get passage(): number | undefined {
    if (this.kind !== 'crossing') return undefined;
    const { enters, leaves } = SKY_SHOW.crossing;
    const share = (this.age - enters) / (leaves - enters);
    return share < 0 || share > 1 ? undefined : share * 2 - 1;
  }

  /** True while shards may fall. The last one needs some time to come down. */
  get isRaining(): boolean {
    const { starts, stops } = SKY_SHOW.shower;
    return this.kind === 'shower' && this.rest === 1 && this.age > starts && this.age < stops;
  }

  /**
   * @param isWaiting true while nothing may begin by itself, because the sky is saved for a big moment
   * @returns what begins at this very moment
   */
  update(seconds: number, { isCalm, isInDanger, isStarHigh }: Below, isWaiting = false): ShowKind | undefined {
    if (this.kind) {
      this.age += seconds;
      if (isInDanger || this.rest < 1) this.rest = clamp01(this.rest - seconds / SKY_SHOW.hurrySeconds);
      if (this.age >= LENGTHS[this.kind] || this.rest === 0) this.end();
      return undefined;
    }
    if (isWaiting) return undefined;
    // Time always goes on. Otherwise, somebody who is busy all the time would never see anything.
    this.wait -= seconds;
    this.calmFor = isCalm ? this.calmFor + seconds : 0;
    if (this.wait > 0 || this.calmFor < SKY_SHOW.calmSeconds) return undefined;
    this.begin(this.next(isStarHigh));
    return this.kind;
  }

  /** The explorer wakes up somewhere else. */
  end(): void {
    this.kind = undefined;
    this.wait = this.plan.every;
  }

  /** Begins at once. If another one is still on, it has to go first. */
  begin(kind: ShowKind): void {
    this.kind = kind;
    this.age = 0;
    this.rest = 1;
    this.seen[kind]++;
  }

  /** They take turns, but nobody can see a crossing if the star is behind the hills. */
  private next(isStarHigh: boolean): ShowKind {
    const { crossing, shower } = this.seen;
    return isStarHigh && crossing <= shower ? 'crossing' : 'shower';
  }
}
