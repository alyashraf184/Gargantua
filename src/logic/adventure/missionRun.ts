import { MISSION } from '../../config/adventureTuning';
import type { ChasePlan, HandsOn, ItemWay, Mission, MissionStep, SailPlan, Spot } from '../../data/adventure';
import { ramp } from '../ease';
import { talkSeconds } from '../talk';
import type { Terrain } from '../terrain';

export type MissionNews =
  | { kind: 'item'; index: number; found: number; total: number; x: number; y: number }
  /** A step is done. `next` is undefined after the last one. */
  | { kind: 'step'; next: MissionStep | undefined }
  /** Lima has said everything she wanted to say, and the step can begin. */
  | { kind: 'heard' }
  /** Everything has melted before it was used. Back to the start of the errand. */
  | { kind: 'melted' }
  /** The countdown has ended. */
  | { kind: 'late' };

/** Something that needs a held key: a machine, or a thing that wants to be turned. */
export interface Usable {
  at: Spot;
  seconds: number;
  hint: string;
  /** What the hands do with it. Most things are repaired. */
  hands?: HandsOn;
  /** The number of the thing to turn. Machines have none. */
  item?: number;
}

/** A place, with its height. */
interface Place {
  x: number;
  y: number;
}

type CollectStep = MissionStep & { do: 'collect' };

/** Height of a spot. Without y, it lies on the ground. */
export const heightOf = ({ x, y }: Spot, terrain: Terrain): number => y ?? terrain.groundY(x);

/** Keeps track of how far a mission has come. */
export class MissionRun {
  /** Things of the current step that are already picked up, by number. */
  readonly collected: Set<number>;
  /** Seconds left in the current step, if it has a countdown. */
  left: number | undefined;
  /** Seconds until everything has melted. It goes on until all of it is used. */
  meltsIn: number | undefined;
  /** Seconds since somebody came here. Whatever moves by itself follows this clock. */
  time = 0;
  /** Seconds until Lima has said everything. */
  private talksFor = 0;

  /**
   * @param done how many steps were finished on an earlier visit
   * @param items what was already picked up for the next step
   */
  constructor(
    readonly mission: Mission,
    private readonly terrain: Terrain,
    public done = 0,
    items: Iterable<number> = [],
  ) {
    this.collected = new Set(items);
    // Whoever comes back later has already heard what Lima says here.
    this.startClock();
  }

  /** The step to do now, or undefined once everything is done. */
  get step(): MissionStep | undefined {
    return this.mission.steps[this.done];
  }

  get isDone(): boolean {
    return this.step === undefined;
  }

  /** True while Lima talks. Then nobody has to do anything. */
  get isListening(): boolean {
    return this.talksFor > 0;
  }

  /** True while the explorer has to run away from something. */
  get isEscaping(): boolean {
    const { step } = this;
    return step?.do === 'reach' && [step.within, step.flood, step.chase, step.sail].some((it) => it !== undefined);
  }

  /** The storm that blows in this step without a break, or 0. */
  get gale(): number {
    const { step } = this;
    return step?.do === 'reach' ? (step.gale ?? 0) : 0;
  }

  /** What comes after you in this step, if anything does. */
  get chase(): ChasePlan | undefined {
    const { step } = this;
    return step?.do === 'reach' ? step.chase : undefined;
  }

  /** The sail that gives you shade in this step, if there is one. */
  get sail(): SailPlan | undefined {
    const { step } = this;
    return step?.do === 'reach' ? step.sail : undefined;
  }

  /** True once the guardian is a friend. */
  get isCalmed(): boolean {
    return this.mission.steps.slice(0, this.done).some((step) => step.do === 'calm');
  }

  /** How the things of this step want to be found, if there is more to it than walking there. */
  get way(): ItemWay | undefined {
    const { step } = this;
    return step?.do === 'collect' ? step.way : undefined;
  }

  /**
   * Where an escape begins: at the machine that was used right before it.
   * Undefined while nobody has to run.
   */
  get escapeStart(): number | undefined {
    if (this.step?.do !== 'reach') return undefined;
    const before = this.mission.steps[this.done - 1];
    return before?.do === 'use' ? before.at.x : undefined;
  }

  /** What can be used right now, if somebody stands next to it: a machine, or a thing to turn. */
  machineAt(x: number, y: number): Usable | undefined {
    const { step, way } = this;
    if (this.isListening) return undefined;
    if (step?.do === 'collect' && way?.is === 'turned') {
      const item = step.spots.findIndex((spot, index) => !this.collected.has(index) && this.isBeside(spot, x, y));
      return item === -1 ? undefined : { at: step.spots[item], seconds: way.seconds, hint: way.hint, hands: 'pull', item };
    }
    return step?.do === 'use' && this.isBeside(step.at, x, y) ? step : undefined;
  }

  /** It has been used for long enough. @param item the number of the thing, if it was one */
  use(item?: number): MissionNews | undefined {
    if (this.isListening) return undefined;
    if (this.step?.do === 'use') return this.finishStep();
    return item !== undefined && this.way?.is === 'turned' ? this.take(item) : undefined;
  }

  /** Somebody reads faster than Lima talks. */
  hurry(seconds: number): void {
    // A tiny bit is always left, so that the next update can say that she has been heard.
    if (this.isListening) this.talksFor = Math.max(0.001, this.talksFor - seconds);
  }

  /** The guardian is calm now. */
  calm(): MissionNews | undefined {
    return this.step?.do === 'calm' ? this.finishStep() : undefined;
  }

  /** The closest thing that a pulse would open from here. */
  foldedAt(x: number, y: number, reach: number): number | undefined {
    if (this.way?.is !== 'folded') return undefined;
    const isInReach = (it: Place): boolean => Math.hypot(it.x - x, it.y - y) <= reach;
    return this.wanted.map(({ index }) => index).find((index) => isInReach(this.placeOf(index)));
  }

  /** Somebody sent a pulse. */
  feelPulse(x: number, y: number, reach: number): MissionNews | undefined {
    const item = this.foldedAt(x, y, reach);
    return item === undefined ? undefined : this.take(item);
  }

  /** @param isInAir true while the boots touch nothing */
  update(seconds: number, x: number, y: number, isInAir = false): MissionNews | undefined {
    this.time += seconds;
    if (this.isListening) {
      this.talksFor = Math.max(0, this.talksFor - seconds);
      return this.isListening ? undefined : { kind: 'heard' };
    }
    if (this.meltsIn !== undefined) {
      this.meltsIn -= seconds;
      if (this.meltsIn <= 0) return this.melt();
    }
    const { step } = this;
    if (step?.do === 'collect') return this.collect(step, x, y, isInAir);
    if (step?.do !== 'reach') return undefined;
    const isSameHeight = step.y === undefined || Math.abs(step.y - y) < MISSION.itemReach;
    if (Math.abs(step.x - x) <= MISSION.arriveReach && isSameHeight) return this.finishStep();
    if (this.left === undefined) return undefined;
    this.left = Math.max(0, this.left - seconds);
    return this.left === 0 ? { kind: 'late' } : undefined;
  }

  /** After losing all hearts, a countdown starts again. Everything else is kept. */
  restart(): void {
    this.startClock();
    if (this.meltsIn !== undefined) this.meltsIn = this.meltSeconds;
  }

  /** Where to go now: the closest spot of this step. */
  goalFrom(x: number, y?: number): number | undefined {
    return this.goalSpotFrom(x, y)?.x;
  }

  /** The same, with its height. */
  goalSpotFrom(x: number, y?: number): Place | undefined {
    const { step } = this;
    if (!step || step.do === 'calm' || this.isListening) return undefined;
    const place = (spot: Spot): Place => ({ x: spot.x, y: heightOf(spot, this.terrain) });
    if (step.do === 'use') return place(step.at);
    if (step.do === 'reach') return place(step);
    const wayTo = (spot: Place): number => Math.hypot(spot.x - x, y === undefined ? 0 : spot.y - y);
    return this.wanted.map(({ index }) => this.placeOf(index)).sort((a, b) => wayTo(a) - wayTo(b))[0];
  }

  /** The things that can be found right now, with the spots where they belong. */
  get wanted(): { index: number; spot: Spot }[] {
    const { step } = this;
    if (step?.do !== 'collect') return [];
    const left = step.spots.map((spot, index) => ({ index, spot })).filter(({ index }) => !this.collected.has(index));
    return step.way?.is === 'guided' ? left.slice(0, 1) : left;
  }

  /** Where one of the things is at this moment. Some of them never stay in one place. */
  placeOf(index: number, step = this.step): Place {
    if (step?.do !== 'collect') throw new Error('There is nothing to find in this step.');
    const spot = step.spots[index];
    const home = { x: spot.x, y: heightOf(spot, this.terrain) };
    const { way } = step;
    if (way?.is === 'circling') {
      const turn = (this.time / way.seconds + index / step.spots.length) * Math.PI * 2;
      return { x: home.x + Math.cos(turn) * way.width, y: home.y + Math.sin(turn) * way.height };
    }
    if (way?.is !== 'blown') return home;
    const other = way.to[index];
    const there = { x: other.x, y: heightOf(other, this.terrain) };
    const share = blownShare(this.time + index * way.restSeconds * 0.7, way);
    // It hops a little on its way, like a leaf.
    const hop = Math.abs(Math.sin(share * Math.PI * 3)) * 46;
    return { x: home.x + (there.x - home.x) * share, y: home.y + (there.y - home.y) * share - hop };
  }

  /** How loud the closest hidden thing is, from 0 (nothing) to 1 (right here). Undefined if nothing is hidden. */
  loudnessAt(x: number, y: number): number | undefined {
    const { way } = this;
    if (way?.is !== 'hidden') return undefined;
    const ways = this.wanted.map(({ index }) => this.placeOf(index)).map((it) => Math.hypot(it.x - x, it.y - y));
    return Math.max(0, 1 - Math.min(...ways) / way.heardFrom);
  }

  private collect({ way }: CollectStep, x: number, y: number, isInAir: boolean): MissionNews | undefined {
    if (way?.is === 'turned' || way?.is === 'folded') return undefined;
    const rises = way?.is === 'hanging' ? way.height : 0;
    if (rises > 0 && !isInAir) return undefined;
    const found = this.wanted.find(({ index }) => {
      const place = this.placeOf(index);
      const dx = Math.abs(place.x - x);
      // How far the boots are above the place where they have to be.
      const above = place.y - rises - y;
      const isAtHeight = rises > 0 ? above >= 0 && above < MISSION.bellHeight : Math.abs(above) < MISSION.itemReach * 1.4;
      return dx < MISSION.itemReach && isAtHeight;
    });
    return found && this.take(found.index);
  }

  private take(index: number): MissionNews {
    const { step } = this;
    if (step?.do !== 'collect') throw new Error('There is nothing to find in this step.');
    const place = this.placeOf(index);
    this.collected.add(index);
    this.meltsIn ??= this.meltSeconds;
    if (this.collected.size === step.spots.length) return this.finishStep();
    return { kind: 'item', index, found: this.collected.size, total: step.spots.length, ...place };
  }

  private get meltSeconds(): number | undefined {
    const all = this.mission.steps.flatMap((step) => (step.do === 'collect' && step.way?.is === 'melting' ? step.way.seconds : []));
    return all[0];
  }

  private melt(): MissionNews {
    const isMelting = (step: MissionStep): boolean => step.do === 'collect' && step.way?.is === 'melting';
    this.done = this.mission.steps.findIndex(isMelting);
    this.meltsIn = undefined;
    this.collected.clear();
    return { kind: 'melted' };
  }

  private finishStep(): MissionNews {
    // Whatever was used cannot melt any more.
    if (this.step?.do === 'use') this.meltsIn = undefined;
    this.done++;
    this.collected.clear();
    this.beginStep();
    return { kind: 'step', next: this.step };
  }

  private beginStep(): void {
    this.talksFor = talkSeconds(this.step?.hears ?? []);
    this.startClock();
  }

  private startClock(): void {
    const { step } = this;
    this.left = step?.do === 'reach' ? step.within : undefined;
  }

  private isBeside(spot: Spot, x: number, y: number): boolean {
    const isNear = Math.abs(spot.x - x) <= MISSION.useReach;
    return isNear && Math.abs(heightOf(spot, this.terrain) - y) < MISSION.useReach * 2;
  }
}

/** Where something is that the wind blows back and forth: 0 is its own spot, and 1 is the other one. */
function blownShare(time: number, { restSeconds, flySeconds }: ItemWay & { is: 'blown' }): number {
  const half = restSeconds + flySeconds;
  const passed = time % (half * 2);
  const flight = ramp(passed % half, restSeconds, half);
  return passed < half ? flight : 1 - flight;
}
