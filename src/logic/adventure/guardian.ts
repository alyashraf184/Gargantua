import { BODY, GUARDIAN } from '../../config/adventureTuning';
import type { GuardianMove, GuardianPlan } from '../../data/adventure';
import type { Terrain } from '../terrain';
import type { GuardianNews, Part, Tick } from './events';
import type { MissionRun } from './missionRun';

export type GuardianMood =
  | 'asleep'
  | 'waking'
  /** Catching its breath, or waiting for you to come back. */
  | 'waiting'
  // A big jump that ends in two waves along the ground.
  | 'crouching'
  | 'leaping'
  // It digs itself in and comes up again below you.
  | 'sinking'
  | 'digging'
  | 'shaking'
  | 'bursting'
  /** It roars, and rocks fall. */
  | 'roaring'
  // It runs straight through its whole place.
  | 'aiming'
  | 'charging'
  // It glides through the air from one end of its place to the other.
  | 'gathering'
  | 'swooping'
  // It waits at one end of its place until it is as high as you, and shoots to the other end.
  | 'stalking'
  | 'dashing'
  /** All that moving made it dizzy. A pulse calms it down now. */
  | 'dizzy'
  | 'startled'
  | 'calm';

/** A wave of loose ground that runs away from where a guardian has landed. */
export interface Wave {
  x: number;
  readonly direction: -1 | 1;
  /** How far it still runs. */
  left: number;
}

/** Its body can hurt in these moods. */
const ROUGH: ReadonlySet<GuardianMood> = new Set(['leaping', 'bursting', 'charging', 'swooping', 'dashing']);
/** In these moods it does not stand on the ground. */
const FLYING: ReadonlySet<GuardianMood> = new Set(['leaping', 'gathering', 'swooping', 'stalking', 'dashing']);
/** One part of a swoop is low, and another one is high. In between it changes, in shares of half the way. */
const LOW_UNTIL = 0.36;
const HIGH_FROM = 0.6;
/** Whoever is closer to its middle than this touches it. */
const REACH = GUARDIAN.halfWidth * 0.8 + BODY.halfWidth;
/** Nobody can see it in these moods, only the ground above it. */
const BELOW: ReadonlySet<GuardianMood> = new Set(['digging', 'shaking']);

const FIRST_MOOD: Readonly<Record<GuardianMove, GuardianMood>> = {
  slam: 'crouching',
  dive: 'sinking',
  rain: 'roaring',
  charge: 'aiming',
  swoop: 'gathering',
  dash: 'stalking',
};

/** The way of a swoop through the air. */
export interface Swoop {
  readonly from: number;
  readonly to: number;
  /** True if it is low in the middle and high at both ends. Otherwise it is the other way around. */
  readonly isLowInMiddle: boolean;
}

/**
 * The big imagined creature of a star system. It is not evil, only woken up. It
 * moves until it is dizzy, and a pulse in that moment calms it a little. After
 * three of them it is a friend.
 */
export class Guardian implements Part {
  x: number;
  /** Its feet. In a sky without ground, the middle of its body. */
  y: number;
  facing: -1 | 1 = -1;
  mood: GuardianMood = 'asleep';
  since = 0;
  /** How many pulses have helped. */
  calmed = 0;
  readonly waves: Wave[] = [];
  /** What it still wants to do in this round. */
  private readonly todo: GuardianMove[] = [];
  /** Where it will fly, or flies right now. */
  swoop: Swoop | undefined;
  private leap = { from: 0, to: 0 };
  /** Set by a pulse, and looked at in the next tick. */
  private hasFeltPulse = false;

  constructor(
    readonly plan: GuardianPlan,
    private readonly mission: MissionRun,
    private readonly terrain: Terrain,
  ) {
    this.x = plan.home;
    this.y = this.restY;
    if (mission.isCalmed) this.enter('calm');
  }

  /** How many pulses it takes in the end. */
  get pulsesNeeded(): number {
    return this.plan.rounds.length;
  }

  get isAwake(): boolean {
    return this.mood !== 'asleep' && this.mood !== 'calm';
  }

  /** True while it can be seen above the ground. */
  get isOut(): boolean {
    return !BELOW.has(this.mood);
  }

  /** Rocks fall here while it roars. */
  get isRaining(): boolean {
    return this.mood === 'roaring' && this.since > GUARDIAN.roarSeconds;
  }

  /** Is this spot in its place, or right next to it? */
  isNear(x: number, room = 0): boolean {
    const { from, to } = this.plan.arena;
    return x > from - room && x < to + room;
  }

  /** Where it will shoot through the sky in a moment, or does so right now. */
  get lane(): number | undefined {
    const isLocked = this.mood === 'stalking' && this.since > GUARDIAN.stalkSeconds - GUARDIAN.lockSeconds;
    return isLocked || this.mood === 'dashing' ? this.y : undefined;
  }

  /** How far its belly is above the ground when it swoops over this spot. */
  heightAt({ from, to, isLowInMiddle }: Swoop, x: number): number {
    const share = Math.min(1, Math.abs(x - (from + to) / 2) / (Math.abs(to - from) / 2));
    const outer = isLowInMiddle ? share : 1 - share;
    const t = Math.min(1, Math.max(0, (outer - LOW_UNTIL) / (HIGH_FROM - LOW_UNTIL)));
    return GUARDIAN.swoopLow + (GUARDIAN.swoopHigh - GUARDIAN.swoopLow) * t * t * (3 - 2 * t);
  }

  /** Will it hit somebody who stands here? Its wings reach farther than its middle. */
  isLowOver(swoop: Swoop, x: number): boolean {
    return [x - REACH, x, x + REACH].some((it) => this.heightAt(swoop, this.inside(it)) < BODY.height);
  }

  /** @returns true if the pulse helped. */
  feelPulse({ x, y }: { x: number; y: number }, reach: number): boolean {
    // On the ground, only the way to it counts.
    const height = this.plan.floats === undefined ? 0 : y - BODY.height / 2 - this.y;
    if (this.mood !== 'dizzy' || Math.hypot(x - this.x, height) > reach + GUARDIAN.halfWidth) return false;
    this.hasFeltPulse = true;
    return true;
  }

  step(tick: Tick): void {
    if (this.mood === 'calm') return;
    this.since += tick.seconds;
    const news = this.act(tick);
    if (news) tick.tell({ kind: 'guardian', what: news, x: this.x });
    this.moveWaves(tick);
    if (tick.isHonest) return;
    if (ROUGH.has(this.mood) && this.touches(tick)) tick.hurt('guardian', this.x);
  }

  /** It falls asleep again, but it remembers every pulse that has helped. */
  reset(): void {
    if (this.mood === 'calm') return;
    this.x = this.plan.home;
    this.y = this.restY;
    this.waves.length = 0;
    this.todo.length = 0;
    this.swoop = undefined;
    this.enter('asleep');
  }

  private act(tick: Tick): GuardianNews | undefined {
    const { walker, seconds } = tick;
    const { since } = this;
    if (!FLYING.has(this.mood)) this.y = this.closerTo(this.restY, GUARDIAN.settleSpeed * seconds);
    switch (this.mood) {
      case 'asleep':
        if (this.mission.step?.do !== 'calm' || !this.isNear(walker.x)) return undefined;
        if (Math.abs(walker.x - this.x) > GUARDIAN.notices) return undefined;
        this.enter('waking');
        return 'wakes';
      case 'waking':
        this.look(walker.x);
        if (since >= GUARDIAN.wakeSeconds) this.startRound();
        return undefined;
      case 'waiting':
        this.look(walker.x);
        if (since < GUARDIAN.pauseSeconds || !this.isNear(walker.x, GUARDIAN.patience)) return undefined;
        return this.nextMove();
      case 'crouching':
        this.look(walker.x);
        if (since < GUARDIAN.crouchSeconds) return undefined;
        this.leap = { from: this.x, to: this.inside(walker.x) };
        this.enter('leaping');
        return 'leaps';
      case 'leaping':
        return this.fly();
      case 'sinking':
        if (since >= GUARDIAN.sinkSeconds) this.enter('digging');
        return undefined;
      case 'digging':
        this.look(walker.x);
        this.x = this.inside(this.x + this.facing * Math.min(GUARDIAN.digSpeed * seconds, Math.abs(walker.x - this.x)));
        if (since < GUARDIAN.longestDig && Math.abs(walker.x - this.x) > 12) return undefined;
        if (since < GUARDIAN.shortestDig) return undefined;
        this.enter('shaking');
        return 'warns';
      case 'shaking':
        if (since < GUARDIAN.shakeSeconds) return undefined;
        this.enter('bursting');
        return 'leaps';
      case 'bursting':
        if (since < GUARDIAN.burstSeconds) return undefined;
        this.enter('waiting');
        return 'lands';
      case 'roaring':
        if (since >= GUARDIAN.rainSeconds) this.enter('waiting');
        return undefined;
      case 'aiming':
        this.look(walker.x);
        if (since < GUARDIAN.aimSeconds) return undefined;
        this.enter('charging');
        return 'leaps';
      case 'charging':
        return this.run(seconds);
      case 'gathering':
        return this.gather(walker.x, seconds);
      case 'swooping':
        return this.glide();
      case 'stalking':
        return this.stalk(walker, seconds);
      case 'dashing':
        return this.dash(seconds);
      case 'dizzy':
        return this.sway();
      case 'startled':
        if (since < GUARDIAN.startleSeconds) return undefined;
        this.startRound();
        return undefined;
      case 'calm':
        return undefined;
    }
  }

  private startRound(): void {
    this.todo.push(...(this.plan.rounds[this.calmed] ?? []));
    this.enter('waiting');
  }

  private nextMove(): GuardianNews {
    const move = this.todo.shift();
    if (!move) {
      this.enter('dizzy');
      return 'dizzy';
    }
    this.enter(FIRST_MOOD[move]);
    return move === 'rain' ? 'roars' : 'warns';
  }

  private fly(): GuardianNews | undefined {
    const t = Math.min(1, this.since / GUARDIAN.leapSeconds);
    const { from, to } = this.leap;
    this.x = from + (to - from) * t;
    this.y = this.terrain.groundY(this.x) - GUARDIAN.leapHeight * 4 * t * (1 - t);
    if (t < 1) return undefined;
    for (const direction of [-1, 1] as const) {
      this.waves.push({ x: this.x + direction * GUARDIAN.halfWidth * 0.6, direction, left: GUARDIAN.waveLength });
    }
    this.enter('waiting');
    return 'lands';
  }

  private run(seconds: number): GuardianNews | undefined {
    const next = this.x + this.facing * GUARDIAN.chargeSpeed * seconds;
    this.x = this.inside(next);
    if (this.x === next) return undefined;
    this.enter('waiting');
    return 'lands';
  }

  /** It rises to the end of its place that is closer. Signs show the way that it will take. */
  private gather(preyX: number, seconds: number): GuardianNews | undefined {
    const [left, right] = [this.inside(-Infinity), this.inside(Infinity)];
    if (!this.swoop) {
      const isLeft = Math.abs(this.x - left) < Math.abs(this.x - right);
      const [from, to] = isLeft ? [left, right] : [right, left];
      // It aims at the part where somebody is right now.
      const isInMiddle = Math.abs(preyX - (left + right) / 2) < (right - left) / 4;
      this.swoop = { from, to, isLowInMiddle: isInMiddle };
    }
    const { swoop } = this;
    const t = 1 - Math.exp(-4 * seconds);
    this.facing = swoop.to > swoop.from ? 1 : -1;
    this.x += (swoop.from - this.x) * t;
    this.y += (this.terrain.groundY(swoop.from) - this.heightAt(swoop, swoop.from) - this.y) * t;
    if (this.since < GUARDIAN.gatherSeconds) return undefined;
    this.enter('swooping');
    return 'leaps';
  }

  private glide(): GuardianNews | undefined {
    const { swoop } = this;
    if (!swoop) return undefined;
    const t = Math.min(1, this.since / GUARDIAN.swoopSeconds);
    this.x = swoop.from + (swoop.to - swoop.from) * t;
    this.y = this.terrain.groundY(this.x) - this.heightAt(swoop, this.x);
    if (t < 1) return undefined;
    this.swoop = undefined;
    this.enter('waiting');
    return 'lands';
  }

  /** It flies to the closer end of its place, and moves up and down with you. */
  private stalk({ x, y }: { x: number; y: number }, seconds: number): GuardianNews | undefined {
    const [left, right] = [this.inside(-Infinity), this.inside(Infinity)];
    const end = Math.abs(this.x - left) < Math.abs(this.x - right) ? left : right;
    this.x += (end - this.x) * (1 - Math.exp(-5 * seconds));
    this.look(x);
    if (this.lane === undefined) this.y = this.closerTo(y - BODY.height / 2, GUARDIAN.stalkSpeed * seconds);
    if (this.since < GUARDIAN.stalkSeconds) return undefined;
    this.facing = end === left ? 1 : -1;
    this.enter('dashing');
    return 'leaps';
  }

  /** In the air there is nothing to land on, so its end makes no news. */
  private dash(seconds: number): undefined {
    const next = this.x + this.facing * GUARDIAN.dashSpeed * seconds;
    this.x = this.inside(next);
    if (this.x !== next) this.enter('waiting');
  }

  private sway(): GuardianNews | undefined {
    if (this.hasFeltPulse) {
      this.hasFeltPulse = false;
      this.calmed++;
      if (this.calmed < this.pulsesNeeded) {
        this.enter('startled');
        return 'calmer';
      }
      this.waves.length = 0;
      this.enter('calm');
      return 'calm';
    }
    if (this.since >= GUARDIAN.dizzySeconds) this.startRound();
    return undefined;
  }

  private moveWaves({ seconds, walker, isHonest, terrain, hurt }: Tick): void {
    for (const wave of this.waves) {
      const distance = GUARDIAN.waveSpeed * seconds;
      wave.x += wave.direction * distance;
      wave.left -= distance;
      const above = terrain.groundY(wave.x) - walker.y;
      const isHit = Math.abs(walker.x - wave.x) < GUARDIAN.waveWidth / 2 && above < GUARDIAN.waveHeight;
      if (isHit && above > -20 && !isHonest) hurt('guardian', wave.x);
    }
    const running = this.waves.filter(({ x, left }) => left > 0 && this.isNear(x));
    if (running.length < this.waves.length) this.waves.splice(0, this.waves.length, ...running);
  }

  /** While it charges, it keeps its head down, so that you can jump over it. */
  private touches({ walker }: Tick): boolean {
    const { mood } = this;
    if (mood === 'dashing') {
      const behind = (this.x - walker.x) * this.facing;
      const beside = Math.abs(walker.y - BODY.height / 2 - this.y);
      return behind > -REACH && behind < GUARDIAN.dashLength && beside < GUARDIAN.dashThickness + BODY.height / 2;
    }
    const height =
      mood === 'charging' ? GUARDIAN.chargeHeight : mood === 'swooping' ? GUARDIAN.swoopThickness : GUARDIAN.height;
    return Math.abs(walker.x - this.x) < REACH && walker.y > this.y - height && walker.y - BODY.height < this.y;
  }

  /** Where it rests: on the ground, or at its favorite height in the sky. */
  private get restY(): number {
    return this.plan.floats ?? this.terrain.groundY(this.x);
  }

  private closerTo(height: number, distance: number): number {
    return this.y + Math.min(distance, Math.max(-distance, height - this.y));
  }

  private look(x: number): void {
    if (Math.abs(x - this.x) > 6) this.facing = x < this.x ? -1 : 1;
  }

  /** It never leaves its place. */
  private inside(x: number): number {
    const { from, to } = this.plan.arena;
    return Math.min(to - GUARDIAN.halfWidth, Math.max(from + GUARDIAN.halfWidth, x));
  }

  private enter(mood: GuardianMood): void {
    this.mood = mood;
    this.since = 0;
    this.hasFeltPulse = false;
  }
}
