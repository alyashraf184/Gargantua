import { STORM, UPDRAFT, WIND } from '../../config/adventureTuning';
import type { Adventure, Updraft } from '../../data/adventure';
import type { Stretch } from '../../data/types';
import type { Terrain } from '../terrain';
import type { Walker } from '../walker';
import { gustAt } from '../wind';
import { Rhythm, type Stage } from './rhythm';
import { isUnderRoof } from './shadows';

/**
 * All the air that moves on a planet: stretches of wind, columns of rising air,
 * and a storm that comes and goes.
 */
export class Winds {
  /** Undefined on planets without a storm. */
  readonly storm: Rhythm | undefined;
  /** The storm of an escape, which does not stop. 0 at all other times. */
  gale = 0;
  /** True while the volcano is awake. Then hot air comes out of the chimneys. */
  isHot = false;
  private elapsed = 0;
  /** How much of the storm has already arrived, from 0 to 1. */
  private swell = 0;

  /** @param roofs where the storm cannot get in */
  constructor(
    private readonly plan: Pick<Adventure, 'winds' | 'updrafts' | 'storm'>,
    private readonly terrain: Terrain,
    private readonly roofs: readonly Stretch[],
  ) {
    this.storm = plan.storm && new Rhythm(plan.storm, STORM);
  }

  /** @returns the new stage of the storm, at the moment when it changes. */
  step(seconds: number): Stage | undefined {
    this.elapsed += seconds;
    const change = seconds / STORM.swellSeconds;
    this.swell = Math.min(1, Math.max(0, this.swell + (this.isStormy ? change : -change)));
    return this.gale === 0 ? this.storm?.step(seconds) : undefined;
  }

  /** True while a storm blows, whichever it is. */
  get isStormy(): boolean {
    return this.gale !== 0 || this.storm?.stage === 'here';
  }

  /** The storm in this moment, from 0 to 1. */
  get stormStrength(): number {
    return this.swell;
  }

  /** The strength of the ordinary wind, from the steady part up to 1. */
  get strength(): number {
    return WIND.steady + (1 - WIND.steady) * gustAt(this.elapsed * WIND.quicker);
  }

  /** The wind at this spot. Above zero it blows to the right. */
  at(x: number, y: number): number {
    const zone = this.plan.winds.find(
      ({ from, to, above = Infinity, below = -Infinity }) => x >= from && x <= to && y <= above && y >= below,
    );
    const isSheltered = this.swell === 0 || isUnderRoof(this.roofs, this.terrain, x, y);
    return (zone ? zone.push * this.strength : 0) + (isSheltered ? 0 : this.stormPush * this.swell);
  }

  /**
   * How hard the wind pushes. Boots on the ground hold you, so somebody who
   * stands still stays where they are.
   */
  pushOn({ x, y, standingOn }: Walker, direction: -1 | 0 | 1): number {
    const isInTheAir = standingOn === null;
    if (!isInTheAir && direction === 0) return 0;
    return this.at(x, y) * (isInTheAir ? 1 : WIND.onGround);
  }

  /** How fast the air rises at this spot. */
  liftAt(x: number, y: number): number {
    const updraft = this.rising.find((it) => Math.abs(it.x - x) < it.width / 2);
    if (!updraft) return 0;
    return UPDRAFT.speed * Math.min(1, Math.max(0, (y - updraft.top) / UPDRAFT.fades));
  }

  /** Is there a column of rising air that somebody at this spot could jump into? */
  isRisingNear(x: number, y: number): boolean {
    return this.rising.some((it) => Math.abs(it.x - x) < it.width / 2 + UPDRAFT.near && y > it.top);
  }

  /** The next big gust, as somebody at this spot would notice it. */
  gustFor(x: number, y: number): 'coming' | 'here' | undefined {
    const { storm } = this;
    if (!storm || this.gale !== 0 || storm.stage === 'quiet') return undefined;
    if (isUnderRoof(this.roofs, this.terrain, x, y)) return undefined;
    return storm.stage === 'warning' ? 'coming' : 'here';
  }

  /** All columns of air that rise right now. */
  private get rising(): readonly Updraft[] {
    const { updrafts = [] } = this.plan;
    return this.isHot ? updrafts : updrafts.filter((it) => !it.isHot);
  }

  private get stormPush(): number {
    return this.gale || (this.plan.storm?.push ?? 0);
  }
}
