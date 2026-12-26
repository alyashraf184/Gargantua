import { BODY, ENERGY, GUARDIAN, SKYFALL } from '../src/config/adventureTuning';
import type { Planet } from '../src/data/types';
import type { AdventureRun } from '../src/logic/adventure/adventureRun';
import type { Guardian, GuardianMood, Wave } from '../src/logic/adventure/guardian';
import { placeAt } from '../src/logic/comfort';
import type { Walker } from '../src/logic/walker';
import type { Direction } from './heroBrain';

/** What to press in front of a guardian. */
export interface FightKeys {
  direction: Direction;
  jump: boolean;
  pulse: boolean;
  /** Only in a sky without ground: up is -1 and down is 1. */
  swims?: Direction;
}

/** Nobody wants to stand close to the middle of these. */
interface Danger {
  x: number;
  reach: number;
  weight: number;
}

/** It looks for shade when the suit gets this uncomfortable, and leaves it when it is fine again. */
const TOO_HOT = 0.4;
const COOL = 0.95;
/** Close enough to a dizzy guardian to send a pulse. */
const PULSE_FROM = 140;
/** It stops this close to the place where it wants to be. */
const CLOSE_ENOUGH = 8;
/** It jumps over a wave that arrives in this many seconds. */
const JUMP_BEFORE = 0.2;
const WAVE_IS_CLOSE = 90;
/** The same for somebody big who runs at the robot. */
const JUMP_BEFORE_THE_RUNNER = 0.3;
/** Whoever is closer to the middle of a guardian than this gets touched. */
const TOUCH = GUARDIAN.halfWidth * 0.8 + BODY.halfWidth;

/**
 * How the robot player stands up to a guardian. In every moment it looks for the
 * best place to be, like somebody who has understood the rules: away from where
 * the big one lands, away from the marks of falling rocks, and close to it when
 * it is dizzy.
 */
export class HeroFight {
  private moodBefore: GuardianMood = 'asleep';
  /** Where the guardian will land: it jumps at the place where you were. */
  private target = 0;
  private isCooling = false;

  constructor(
    private readonly planet: Planet,
    private readonly walker: Walker,
    private readonly run: AdventureRun,
    private readonly guardian: Guardian,
    /** False: it just runs at the guardian and hopes for the best. */
    private readonly isCareful: boolean,
    private readonly reaction: number,
  ) {}

  next(): FightKeys {
    const { guardian, walker, run, reaction } = this;
    const { mood, since } = guardian;
    if (mood === 'leaping' && this.moodBefore !== 'leaping') this.target = walker.x;
    this.moodBefore = mood;
    if (run.comfort < TOO_HOT) this.isCooling = true;
    else if (run.comfort > COOL) this.isCooling = false;

    const isClose = Math.abs(guardian.x - walker.x) < PULSE_FROM;
    const isReady = mood === 'dizzy' && since > reaction;
    const goal = isReady || !this.isCareful ? guardian.x : this.bestPlace();
    const isThere = isReady ? isClose : Math.abs(goal - walker.x) < CLOSE_ENOUGH;
    const way: Direction = isThere ? 0 : goal > walker.x ? 1 : -1;
    // Whoever flies along with a wave comes down right on top of it.
    const isAlong = this.isCareful && walker.standingOn === null && this.waveBelow?.direction === way;
    // Running away from a runner does not help. Standing still and jumping does.
    const isRunner = this.isCareful && this.runnerDistance < Infinity;
    const isRunnerHere = this.runnerDistance < GUARDIAN.chargeSpeed * JUMP_BEFORE_THE_RUNNER;
    return {
      direction: isAlong || isRunner ? 0 : way,
      jump: this.isCareful && walker.standingOn !== null && (this.isWaveComing || isRunnerHere),
      pulse: isReady && isClose && run.vitals.energy >= ENERGY.pulse,
    };
  }

  /** How far away the big one is while it runs at the robot. Infinity if it does not. */
  private get runnerDistance(): number {
    const { mood, x, facing } = this.guardian;
    const distance = (this.walker.x - x) * facing;
    return mood === 'charging' && distance > -TOUCH ? distance - TOUCH : Infinity;
  }

  /** A wave that is about to run through below the robot. */
  private get waveBelow(): Wave | undefined {
    return this.guardian.waves.find(({ x, direction }) => {
      const distance = (this.walker.x - x) * direction;
      return distance > -GUARDIAN.waveWidth && distance < WAVE_IS_CLOSE;
    });
  }

  private get isWaveComing(): boolean {
    return this.guardian.waves.some(({ x, direction }) => {
      const distance = (this.walker.x - x) * direction - GUARDIAN.waveWidth / 2;
      return distance > 0 && distance < GUARDIAN.waveSpeed * JUMP_BEFORE;
    });
  }

  /** The spot nearby where the least can happen. */
  private bestPlace(): number {
    const { from, to } = this.guardian.plan.arena;
    const dangers = this.dangers;
    let best = { x: this.walker.x, cost: Infinity };
    for (let x = from - GUARDIAN.patience - 20; x <= to; x += 10) {
      const cost = this.costAt(x, dangers);
      if (cost < best.cost) best = { x, cost };
    }
    return best.x;
  }

  private costAt(x: number, dangers: readonly Danger[]): number {
    const { from, to } = this.guardian.plan.arena;
    let cost = Math.abs(x - this.walker.x) / 400;
    for (const danger of dangers) {
      const distance = Math.abs(danger.x - x);
      if (distance < danger.reach) cost += danger.weight * (1.5 - distance / danger.reach);
    }
    const { swoop } = this.guardian;
    // Lights on the ground show where it will fly low.
    if (swoop && this.guardian.isLowOver(swoop, x)) cost += 8;
    // It likes to have some room on both sides.
    if (!this.isCooling && (x < from + 100 || x > to - 100)) cost += 1;
    if (this.isCooling && !this.isCoolAround(x)) cost += 3;
    return cost;
  }

  /** The robot may stop a bit too early or too late, and it has to be cool there, too. */
  private isCoolAround(x: number): boolean {
    const { layout } = this.planet;
    return [x - CLOSE_ENOUGH, x + CLOSE_ENOUGH].every((it) => placeAt(layout, it, this.walker.y) === 'safe');
  }

  private get dangers(): Danger[] {
    const { mood, x } = this.guardian;
    const rocks = this.run.skyfall.rocks
      .filter(({ left }) => left < SKYFALL.warningSeconds - this.reaction)
      .map((rock) => ({ x: rock.x, reach: SKYFALL.reach + BODY.halfWidth + 14, weight: 6 }));
    if (mood === 'leaping') return [...rocks, { x: this.target, reach: TOUCH + 50, weight: 10 }];
    if (mood === 'shaking' || mood === 'bursting') return [...rocks, { x, reach: TOUCH + 40, weight: 10 }];
    if (mood === 'digging' || mood === 'gathering' || mood === 'swooping') return rocks;
    return [...rocks, { x, reach: 190, weight: 2 }];
  }
}
