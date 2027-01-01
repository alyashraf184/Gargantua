import { ENERGY, ERUPTION, PULSE, SKYFALL, STORM } from '../src/config/adventureTuning';
import type { Adventure } from '../src/data/adventure';
import type { Planet, ScanTarget, Stretch } from '../src/data/types';
import type { AdventureRun } from '../src/logic/adventure/adventureRun';
import type { Creature } from '../src/logic/adventure/creature';
import type { Tide } from '../src/logic/adventure/floes';
import { enduranceIn } from '../src/logic/adventure/gear';
import type { Guardian } from '../src/logic/adventure/guardian';
import { heightOf } from '../src/logic/adventure/missionRun';
import type { Stage } from '../src/logic/adventure/rhythm';
import { isInside } from '../src/logic/adventure/shadows';
import { placeAt } from '../src/logic/comfort';
import { stepWalker, type Walker, type WalkerBody } from '../src/logic/walker';
import {
  inAir, inputFor, IS_THERE, isCloseTo, keyOf, keysFor, keysToward, wayLeft, type Land, type Move, type Spot,
} from './explorer';
import { HeroFight } from './heroFight';
import { bodyFor, TICK } from './helpers';
import { routerFor, type Router, type SwimPlan } from './route';
import { SkyEyes } from './skyEyes';
import { SkyFight } from './skyFight';
import { SkyRush } from './skyRush';

/**
 * The brain of a robot player. It looks at the game, and answers with the keys it
 * wants to press. The same brain plays the quick simulation in hero.ts and the
 * real game in tools/playtest. It reacts like a person: a little late, and not to
 * everything. If it can win, people can too.
 */

/** Nobody reacts faster than this. */
const REACTION = 0.3;
const MANY_PLANS = 400;
/** Back at the same spot this often, it stops thinking and just goes for it. */
const TOO_OFTEN = 5;
/** What a creature does right before it hurts. */
const THREATS: ReadonlySet<string> = new Set([
  'toddling', 'swelling', 'warning', 'aiming', 'diving', 'sliding', 'rolling', 'lunging', 'rising', 'sinking',
]);
/** It keeps this many seconds of air in its tank, just to be sure. */
const SPARE_AIR = 4;
/** It rests in a safe place if the suit is less comfortable than this. */
const NEEDS_REST = 0.7;
/** It sees shade that walks around from this far away. */
const SEES_SHADE = 520;
/** It stays this close to the middle of such a shade, and this far away from its end. */
const IN_THE_MIDDLE = 40;
const FROM_THE_END = 45;
/** How long it waits for a geyser, or until a way is free again. */
const PATIENCE = 12;
/** Whoever falls into the hot air of a chimney floats there until the volcano is quiet again. */
const LONGEST_FLOAT = ERUPTION.warningSeconds + ERUPTION.hereSeconds + 5;
/** No escape through a sky takes longer than this, even if it goes wrong a few times. */
const LONGEST_RUSH = 90;
/** A storm or a volcano takes longer to come. */
const STORM_PATIENCE = 40;
/** It gets out of the way if it is this close to the mark of a falling rock. */
const TOO_CLOSE = SKYFALL.reach + 16;

export type Direction = -1 | 0 | 1;

export interface HeroKeys {
  direction: Direction;
  /** True at the moment when jump is pressed. */
  jump: boolean;
  /** True while Reality View should be on. */
  isHonest: boolean;
  /** True at the moment when the pulse is sent. */
  pulse: boolean;
  /** True while the scan key is held. */
  holdsScan: boolean;
  /** Only under water and in thick air: up is -1 and down is 1. */
  swims: Direction;
}

/** One moment of a jump the way the robot imagines it. */
interface Wish {
  x: number;
  standingOn: Walker['standingOn'];
  direction: Direction;
  hasJumped: boolean;
}

/** Give it the seconds that have passed, and it answers with the next keys. */
export type Play<Result = void> = Generator<HeroKeys, Result, number>;

export interface HeroRules {
  /** False: it never uses the pulse and never hides, to see how dangerous a place is. */
  isCareful?: boolean;
}

export class HeroBrain {
  private readonly body: WalkerBody;
  private readonly isCareful: boolean;
  /** Only for somebody careful, in a sky without ground. */
  private readonly eyes: SkyEyes | undefined;
  private readonly rush: SkyRush | undefined;
  /** True as soon as something hit the robot, so that it makes a new plan. */
  private isShaken = false;
  private hearts: number;
  /** For every spot, how long it takes to get to a safe place, such as some air. */
  private waysToSafetyMap: Map<string, number> | undefined;

  constructor(
    private readonly planet: Planet,
    private readonly adventure: Adventure,
    private readonly walker: Walker,
    private readonly run: AdventureRun,
    { isCareful = true }: HeroRules = {},
  ) {
    this.body = bodyFor(planet);
    this.isCareful = isCareful;
    const { terrain } = this.land;
    if (isCareful && terrain.sky) {
      this.eyes = new SkyEyes(walker, run, terrain, REACTION);
      this.rush = new SkyRush(walker, this.body, run, this.eyes);
    }
    this.hearts = run.vitals.hearts;
  }

  /** In the storm of an escape, every jump goes farther than on other days. */
  private get router(): Router {
    const { gale, escapeStart } = this.run.mission;
    const storm = gale !== 0 && escapeStart !== undefined ? { push: gale, fromX: escapeStart } : undefined;
    const router = routerFor(this.planet, this.adventure, storm);
    // In an escape, the volcano does not calm down again.
    return this.run.volcano?.left === Infinity ? router.whileChimneysBlow : router;
  }

  /** The same land without imagined walls, because it knows how to walk through them. */
  private get land(): Land {
    return this.router.land;
  }

  /** Plays the mission from wherever it is to the last step. */
  *finishMission(): Play {
    const { mission } = this.run;
    const { terrain } = this.land;
    for (let step = mission.step; step; step = mission.step) {
      // Even if everything goes wrong, time goes on.
      yield* this.press(0);
      // While Lima talks, there is nothing to do but listen.
      if (mission.isListening) continue;
      const before = mission.done;
      if (step.do === 'use') {
        const { x } = step.at;
        const y = heightOf(step.at, terrain);
        yield* this.goWhere(
          (it) => Math.abs(it.x - x) < 24 && Math.abs(it.y - y) < 20,
          () => mission.done !== before,
        );
        yield* this.useMachine();
        continue;
      }
      if (step.do === 'calm') {
        if (!this.run.guardian) throw new Error('There is nobody to calm.');
        yield* this.calmGuardian(this.run.guardian);
        continue;
      }
      // Things that move come back to their own spot again and again. So that is where it waits.
      const wanted = mission.wanted.sort((a, b) => this.wayTo(a.spot) - this.wayTo(b.spot))[0];
      const { size } = mission.collected;
      const spot = wanted?.spot ?? (step.do === 'reach' ? step : { x: 0 });
      const y = heightOf(spot, terrain);
      const isDone = (): boolean => mission.done !== before || mission.collected.size !== size;
      yield* this.goWhere((it) => Math.abs(it.x - spot.x) < 24 && Math.abs(it.y - y) < 20, isDone);
      if (wanted && !isDone()) yield* this.take(wanted.index, isDone);
    }
  }

  private wayTo({ x }: { x: number }): number {
    return Math.abs(x - this.walker.x);
  }

  /** It has reached the place. On most planets, there is one more thing to do. */
  private *take(index: number, isDone: () => boolean): Play {
    const { mission } = this.run;
    const { way } = mission;
    this.isShaken = false;
    for (let left = PATIENCE; left > 0 && !isDone() && !this.isShaken; ) {
      if (way?.is === 'turned') {
        left -= yield* this.press(0, { holdsScan: true });
      } else if (way?.is === 'folded') {
        left -= yield* this.press(0, { pulse: this.run.vitals.energy >= ENERGY.pulse && this.run.sincePulse > REACTION * 2 });
      } else if (way?.is === 'hanging') {
        const jump = this.walker.standingOn !== null;
        left -= yield* this.press(0, { jump, swims: -1 });
      } else if (way?.is === 'circling') {
        const { x, y } = mission.placeOf(index);
        const { direction, swims = 0 } = keysToward(this.walker, x, y);
        left -= yield* this.press(direction, { swims, jump: this.walker.standingOn !== null && swims === -1 });
      } else {
        left -= yield* this.press(0);
      }
    }
  }

  /** Goes to a target and holds the scan key until something happens. */
  *scan(target: ScanTarget): Play {
    const y = target.y ?? this.land.terrain.groundY(target.x);
    const isThere = (it: Spot): boolean => Math.abs(it.x - target.x) < 40 && Math.abs(it.y - y) < 40;
    yield* this.goWhere(isThere);
    // A rock is about to fall right here? One step aside, wait for it, and then back again.
    while (this.isUnderRock()) {
      for (let left = 2; left > 0 && this.isUnderRock(); ) left -= yield* this.press(0);
      this.isShaken = false;
      // It waits in front of the mark until the rock is down.
      yield* this.goWhere(isThere);
    }
    this.isShaken = false;
    while (!this.isShaken) yield* this.press(0, { holdsScan: true });
  }

  *goToShip(): Play {
    yield* this.goWhere((it) => Math.abs(it.x - this.planet.layout.shipX) < 40);
  }

  /** Goes to the closest spot of this kind. */
  *goWhere(isGoal: (spot: Spot) => boolean, isDone: () => boolean = () => false): Play {
    const costs = this.router.costsTo(isGoal);
    const visits = new Map<string, number>();
    for (let i = 0; i < MANY_PLANS; i++) {
      yield* this.rushFrom(costs, isDone);
      yield* this.untilStill();
      if (this.isCareful) yield* this.hideFromFlare();
      if (this.isCareful) yield* this.hideFromGlass();
      yield* this.breathe();
      yield* this.findShade();
      yield* this.rest();
      if (isDone()) return;
      this.isShaken = false;
      const here = keyOf(this.walker);
      const visit = (visits.get(here) ?? 0) + 1;
      visits.set(here, visit);
      // Always back at the same place? A few steps to the side help, as they do for people.
      if (visit % 5 === 0) {
        const way = visit % 10 === 0 ? 1 : -1;
        for (let left = 0.25; left > 0; ) left -= yield* this.press(way);
        continue;
      }
      const plan = this.router.plan(this.walker, costs, visit > TOO_OFTEN);
      if (plan.kind === 'arrived') return;
      const needsStorm = plan.kind === 'move' && plan.move.isStormy;
      if (this.isCareful && !needsStorm && this.stormStage !== 'quiet') {
        yield* this.wait(() => this.stormStage !== 'quiet', STORM_PATIENCE);
      } else if (plan.kind === 'swim') {
        yield* this.swimTo(plan);
      } else if (plan.kind === 'walk') {
        yield* this.walkTo(plan.toX);
      } else {
        yield* this.do(plan.move);
      }
    }
    const { x, y } = this.walker;
    throw new Error(`The hero got lost at x ${Math.round(x)}, y ${Math.round(y)}.`);
  }

  private *useMachine(): Play {
    const { mission } = this.run;
    const before = mission.done;
    this.isShaken = false;
    while (!this.isShaken && mission.done === before && mission.machineAt(this.walker.x, this.walker.y)) {
      yield* this.press(0, { holdsScan: true });
    }
  }

  /** Goes to where it sleeps, and dodges until it has felt enough pulses. */
  private *calmGuardian(guardian: Guardian): Play {
    const { mission, vitals } = this.run;
    const { arena, home, floats } = guardian.plan;
    const bed = floats ?? this.land.terrain.groundY(arena.from);
    const before = mission.done;
    const isBed = ({ x, y }: Spot): boolean =>
      guardian.isNear(x) && Math.abs(x - home) < 300 && Math.abs(y - bed) < 20;
    const fight =
      floats === undefined
        ? new HeroFight(this.planet, this.walker, this.run, guardian, this.isCareful, REACTION)
        : new SkyFight(this.walker, this.run, guardian, this.eyes, REACTION);
    while (mission.done === before) {
      yield* this.goWhere(isBed, () => guardian.isAwake || mission.done !== before);
      while (guardian.isAwake && !vitals.isDown) {
        const { direction, ...others } = fight.next();
        yield* this.press(direction, others);
      }
      yield* this.press(0);
    }
  }

  private *untilStill(): Play {
    for (let left = LONGEST_FLOAT; left > 0; ) {
      const isCarried = this.run.floes.isDriftingWith(this.walker);
      if (this.isAfloat || (this.walker.standingOn !== null && this.walker.vx === 0 && !isCarried)) return;
      left -= yield* this.press(this.wayOutOfLava);
    }
    throw new Error('The hero never stops moving.');
  }

  /** Lava throws you up. That is enough time to get back to the closest shore. */
  private get wayOutOfLava(): Direction {
    const { x } = this.walker;
    const pool = this.planet.layout.pools.find(({ from, to }) => x > from && x < to);
    if (!pool) return 0;
    return x - pool.from < pool.to - x ? -1 : 1;
  }

  /** Lets the suit recover, but only where it can. */
  private *rest(): Play {
    if (this.run.isEscaping || this.run.comfort > NEEDS_REST || this.isOnThinIce) return;
    while (this.isSafe && this.run.comfort < 0.99) yield* this.press(this.wayAlongWithShade);
  }

  /** Shade that walks around. It only counts if the robot could walk there without climbing. */
  private get hats(): Stretch[] {
    const { x, y } = this.walker;
    const { terrain } = this.land;
    return this.run.movingShades(y).filter(({ from, to }) => {
      const middle = (from + to) / 2;
      const isClose = Math.abs(middle - x) < SEES_SHADE;
      const hasCliff = terrain.cliffs.some((it) => (it.x - x) * (it.x - middle) < 0);
      return isClose && !hasCliff && Math.abs(terrain.groundY(x) - y) < 20;
    });
  }

  /** Where to walk to stay in the middle of a shade that moves. 0 below a roof of stone. */
  private get wayAlongWithShade(): Direction {
    const { x, y } = this.walker;
    if (placeAt(this.planet.layout, x, y) === 'safe') return 0;
    const shade = this.hats.find((it) => isInside([it], x));
    const way = shade ? (shade.from + shade.to) / 2 - x : 0;
    return Math.abs(way) < IN_THE_MIDDLE ? 0 : way > 0 ? 1 : -1;
  }

  /** The suit is too hot for the way to the next roof, but there is a hat that is closer. */
  private get closestHat(): number | undefined {
    if (this.planet.hazard.kind !== 'heat' || this.run.isEscaping || this.isSafe) return undefined;
    const way = this.waysToSafety.get(keyOf(this.walker)) ?? 0;
    if (this.secondsLeft > way * 1.1 + 0.4) return undefined;
    const middles = this.hats.map(({ from, to }) => (from + to) / 2 - this.walker.x);
    const closest = middles.sort((a, b) => Math.abs(a) - Math.abs(b))[0];
    return closest !== undefined && Math.abs(closest) / this.body.walkSpeed < way ? closest : undefined;
  }

  private *findShade(): Play {
    for (let i = 0; i < 6 && !this.isSafe; i++) {
      const way = this.closestHat;
      if (way === undefined) return;
      this.isShaken = false;
      yield* this.walkTo(this.walker.x + way, true);
    }
  }

  /** In the water and in thick air, there is always a way on. Nobody has to stand still first. */
  private get isAfloat(): boolean {
    return this.walker.standingOn === null && this.land.terrain.carries(this.walker);
  }

  private get waysToSafety(): Map<string, number> {
    const { layout } = this.planet;
    this.waysToSafetyMap ??= this.router.costsTo(({ x, y }) => placeAt(layout, x, y) === 'safe');
    return this.waysToSafetyMap;
  }

  /** The suit is good for this many seconds more. */
  private get secondsLeft(): number {
    const { hazard } = this.planet;
    return this.run.comfort * hazard.drainSeconds * enduranceIn(this.adventure, hazard.kind, this.run.gear);
  }

  /** Is there only just enough air left for the way to the next bubbles? */
  private get needsAir(): boolean {
    const { hazard } = this.planet;
    if (hazard.kind !== 'air' || this.run.isEscaping || this.isSafe) return false;
    return this.secondsLeft < (this.waysToSafety.get(keyOf(this.walker)) ?? 0) * 1.2 + SPARE_AIR;
  }

  /** Swims to the closest air while there is still enough of it for the way. */
  private *breathe(): Play {
    if (!this.needsAir) return;
    for (let i = 0; i < 40 && !this.isSafe; i++) {
      this.isShaken = false;
      const plan = this.router.plan(this.walker, this.waysToSafety);
      if (plan.kind === 'swim') yield* this.swimTo(plan, true);
      else if (plan.kind === 'walk') yield* this.walkTo(plan.toX);
      else if (plan.kind === 'move') yield* this.do(plan.move);
      else break;
    }
    while (this.isSafe && this.run.comfort < 0.99) yield* this.press(0);
  }

  /** Swims in a straight line, and stops early if the air gets short. */
  private *swimTo({ toX, toY, lands }: SwimPlan, isLookingForAir = false): Play {
    const { isHailing } = this.run;
    for (let time = 0; time < 12 && !this.isShaken; ) {
      const { x, y } = this.walker;
      const { direction, swims = 0 } = keysToward(this.walker, toX, toY);
      const isAbove = direction === 0 && swims === 0;
      // From a deck in the sky, everything begins with a jump.
      const jump = this.walker.standingOn !== null && swims === -1;
      time += yield* this.press(direction, { jump, swims: isAbove && lands ? 1 : swims });
      const isThere = isAbove && isCloseTo(this.walker, toX, toY) && (!lands || !this.isAfloat);
      // Something stands in the way, or this is as high as the water goes.
      const isStuck = this.walker.x === x && this.walker.y === y && time > 0.5;
      if (isThere || isStuck || (!isLookingForAir && this.needsAir)) return;
      if (this.isCareful && this.run.isHailing !== isHailing) return;
    }
  }

  /** Away from something big, through a sky without ground. It gives up after a long time. */
  private *rushFrom(costs: ReadonlyMap<string, number>, isDone: () => boolean): Play {
    const { rush, run } = this;
    for (let left = LONGEST_RUSH; rush && left > 0 && run.isEscaping && !isDone(); ) {
      if (costs.get(keyOf(this.walker)) === 0) return;
      const { direction, ...others } = rush.next(this.router, costs);
      left -= yield* this.press(direction, others, true);
    }
  }

  private get isSafe(): boolean {
    return this.run.placeAt(this.walker.x, this.walker.y) === 'safe';
  }

  private get isOnThinIce(): boolean {
    return this.land.thinPlatform(this.walker) !== undefined;
  }

  private *hideFromFlare(): Play {
    const { run } = this;
    while (run.isFlaring && !run.isEscaping) {
      if (run.isCovered(this.walker.x, this.walker.y)) {
        yield* this.press(this.wayAlongWithShade);
        continue;
      }
      yield* this.untilStill();
      this.isShaken = false;
      // Some shade walks around, so it makes a new plan after every step.
      const places = this.router.costsTo((spot) => run.isCovered(spot.x, spot.y));
      const plan = this.router.plan(this.walker, places);
      if (plan.kind === 'walk') yield* this.walkTo(plan.toX);
      else if (plan.kind === 'move') yield* this.do(plan.move);
      yield* this.press(Math.sign(run.wayToShade(this.walker.x)) as Direction);
    }
  }

  /** Flies behind something big, and stays there until the storm is over. */
  private *hideFromGlass(): Play {
    const { run, walker } = this;
    const covers = ({ x, y }: { x: number; y: number }): boolean => run.glass?.covers(x, y) ?? false;
    if (!run.isHailing) return;
    const costs = this.router.costsTo((spot) => covers(spot) && run.placeAt(spot.x, spot.y) === 'safe');
    while (run.isHailing) {
      this.isShaken = false;
      if (covers(walker)) {
        yield* this.press(0);
        continue;
      }
      // Even if a plan does not work, time goes on.
      yield* this.press(0);
      const plan = this.router.plan(walker, costs);
      // The middle of this square is behind something, but the robot is not quite there.
      if (plan.kind === 'arrived') yield* this.press(-1);
      else if (plan.kind === 'swim') yield* this.swimTo(plan);
      else if (plan.kind === 'walk') yield* this.walkTo(plan.toX);
      else yield* this.do(plan.move);
    }
  }

  /**
   * The robot imagines the move without side winds, and steers in the air so that
   * the real one looks the same. People do that without thinking.
   */
  private *do(move: Move): Play {
    if (move.glides) {
      yield* this.glide(move.direction, move.glides);
      return;
    }
    if (move.falls) {
      yield* this.wait(() => this.walker.standingOn !== null);
      return;
    }
    const { standingOn } = this.walker;
    const isCarriedAway = (): boolean => this.walker.standingOn !== standingOn;
    if (move.rides) {
      yield* this.wait(() => !isCarriedAway());
      return;
    }
    if (move.isStormy) {
      yield* this.wait(() => !this.isStormReadyFor(this.imagine(move)), STORM_PATIENCE);
    } else if (move.isHot) {
      yield* this.wait(() => !this.isHotFor(this.imagine(move)), STORM_PATIENCE);
    } else {
      const tide = this.land.tideFor(move, this.walker);
      yield* this.wait(() => !isCarriedAway() && this.isBlocked(this.imagine(move), tide));
    }
    // The floe has left with the robot on it. Time for a new plan.
    if (isCarriedAway()) return;
    if (move.thrown !== undefined) yield* this.wait(() => this.walker.standingOn !== null);
    if (this.isShaken) return;
    const path = this.imagine(move);
    let hasJumped = false;
    for (let t = 0; ; ) {
      const wish = path[Math.floor(t / TICK)];
      if (!wish || this.isShaken) return;
      const ahead = this.walker.x - wish.x;
      const isOff = this.walker.standingOn === null && Math.abs(ahead) > 5;
      const jump: boolean = wish.hasJumped && !hasJumped;
      hasJumped ||= jump;
      t += yield* this.press(isOff ? (ahead > 0 ? -1 : 1) : wish.direction, { jump });
    }
  }

  /** Switches to Reality View, lets a golden path carry it, and switches back at the right place. */
  private *glide(direction: Direction, { path, to }: NonNullable<Move['glides']>): Play {
    const { rides } = this.run;
    const curve = rides.curves[path];
    for (let left = 2; left > 0 && !rides.isRiding && !this.isShaken; ) {
      left -= yield* this.press(direction, { isHonest: true });
    }
    const along: Direction = curve.isLoop ? 0 : to === 0 ? -1 : 1;
    for (let left = 40; left > 0 && !this.isShaken; ) {
      const { place } = rides;
      if (!place || wayLeft(curve, place.distance, to) < IS_THERE) break;
      left -= yield* this.press(along, { isHonest: true });
    }
    yield* this.wait(() => this.walker.standingOn === null, 3);
  }

  private imagine(move: Move): Wish[] {
    const { land } = this;
    const air = land.airFor(move);
    land.floes.show(land.tideFor(move, this.walker));
    const wish = { ...this.walker };
    const path: Wish[] = [];
    let hasJumped = false;
    for (const keys of keysFor(move, wish, land.terrain)) {
      if (!keys) break;
      hasJumped ||= keys.jump;
      stepWalker(wish, { ...inputFor(keys), ...inAir(air, wish, keys.direction) }, this.body, land.terrain, TICK);
      path.push({ x: wish.x, standingOn: wish.standingOn, direction: keys.direction, hasJumped });
    }
    return path;
  }

  /** Stands still for as long as this is true, but not forever. */
  private *wait(isWaiting: () => boolean, patience = PATIENCE): Play {
    for (let left = patience; left > 0 && isWaiting() && !this.isShaken; ) left -= yield* this.press(0);
  }

  /** The storms of an escape never stop, so they do not count here. */
  private get stormStage(): Stage {
    return this.run.isEscaping ? 'quiet' : (this.run.winds.storm?.stage ?? 'quiet');
  }

  /** Is the storm at its full strength, and long enough for this jump? */
  private isStormReadyFor(path: readonly Wish[]): boolean {
    const { storm, stormStrength } = this.run.winds;
    return stormStrength === 1 && storm?.stage === 'here' && storm.left > path.length * TICK;
  }

  /** Does the chimney blow long enough for this flight? */
  private isHotFor(path: readonly Wish[]): boolean {
    const { volcano } = this.run;
    if (!volcano || volcano.stage === 'quiet') return false;
    const left = volcano.left + (volcano.stage === 'warning' ? ERUPTION.hereSeconds : 0);
    return left > path.length * TICK;
  }

  /** Nobody wants to be in the air when the storm comes. */
  private isStormSoon(path: readonly Wish[]): boolean {
    const { storm } = this.run.winds;
    if (!storm || this.run.isEscaping) return false;
    return storm.stage === 'quiet' && storm.left + STORM.warningSeconds < path.length * TICK;
  }

  /** Look before you leap: the platform may be gone, or something jumps out of the lava. */
  private isBlocked(path: readonly Wish[], tide?: Tide): boolean {
    const { floes } = this.run;
    const isTheMoment = floes.isResting && floes.tide === tide && floes.left > path.length * TICK;
    if (tide !== undefined && !isTheMoment) return true;
    if (this.isOnThinIce) return false;
    const last = path.at(-1);
    const thin = last && this.land.thinPlatform(last);
    if (thin !== undefined && this.run.brittle.slabs[thin]?.goneFor !== undefined) return true;
    if (!this.isCareful) return false;
    if (this.isStormSoon(path)) return true;
    if (last && !this.isInSailShade(last.x, path.length * TICK)) return true;
    const xs = path.map(({ x }) => x);
    const [from, to] = [Math.min(...xs) - 30, Math.max(...xs) + 30];
    return this.leapersOut.some(({ x }) => x > from && x < to);
  }

  /** In a giant flare: will this spot be in the shade of the sail, or below a roof, when the robot gets there? */
  private isInSailShade(x: number, seconds: number): boolean {
    const { sail, shadows, mission } = this.run;
    if (!sail.shade || !mission.sail || shadows?.covers(x, this.land.terrain.groundY(x))) return true;
    return x < sail.shade.to + mission.sail.speed * 0.6 * seconds - FROM_THE_END;
  }

  /** @param isLookingForShade true if it already knows that the suit is too hot */
  private *walkTo(toX: number, isLookingForShade = false): Play {
    const direction: Direction = toX > this.walker.x ? 1 : -1;
    const stageBefore = this.run.flares?.stage;
    const stormBefore = this.stormStage;
    for (let left = 50; left > 0 && !this.isShaken; ) {
      const glide = this.walker.vx ** 2 / (2 * this.body.braking);
      if ((toX - this.walker.x) * direction <= glide) return;
      if (this.walker.standingOn === null || this.run.floes.isDriftingWith(this.walker)) return;
      if (this.isCareful && (this.run.flares?.stage !== stageBefore || this.stormStage !== stormBefore)) return;
      if (this.isSafe && this.run.comfort < NEEDS_REST && !this.run.isEscaping) return;
      if (this.isCareful && !isLookingForShade && this.closestHat !== undefined) return;
      const isTooBright = this.isCareful && !this.isInSailShade(this.walker.x + direction * 24, 0);
      const mustWait =
        isTooBright || this.isRockAhead(direction) || this.isGapAhead(direction) || this.isLeaperAhead(direction);
      left -= yield* this.press(mustWait ? 0 : direction);
    }
  }

  /** Which way to go when a rock is about to land right here. 0 if there is none. */
  private get wayOutOfTheMark(): Direction {
    const { x, y, standingOn } = this.walker;
    if (!this.isCareful || standingOn === null) return 0;
    const rock = this.run.skyfall.rocks.find(
      (it) => it.left < SKYFALL.warningSeconds - REACTION && Math.abs(it.x - x) < TOO_CLOSE && y < it.y + 30,
    );
    if (!rock) return 0;
    return rock.x > x ? -1 : 1;
  }

  private isUnderRock(): boolean {
    return this.wayOutOfTheMark !== 0;
  }

  /** Waits in front of a mark on the ground instead of walking into it. */
  private isRockAhead(direction: Direction): boolean {
    if (!this.isCareful) return false;
    const danger = SKYFALL.reach + 24;
    return this.run.skyfall.rocks.some(({ x, left }) => {
      const way = (x - this.walker.x) * direction;
      return left < SKYFALL.warningSeconds - REACTION && way > danger && way < danger + 60;
    });
  }

  /** Keeps away from the shore while something jumps out of the lava. */
  private isLeaperAhead(direction: Direction): boolean {
    if (!this.isCareful) return false;
    return this.leapersOut.some(({ x }) => {
      const way = (x - this.walker.x) * direction;
      return way > 0 && way < 70;
    });
  }

  private get leapersOut(): Creature[] {
    return this.run.creatures.filter(
      ({ kind, mood }) => kind === 'leaper' && (mood === 'warning' || mood === 'leaping'),
    );
  }

  /** A thin platform on the way has just fallen. It will be back in a moment. */
  private isGapAhead(direction: Direction): boolean {
    if (this.isOnThinIce) return false;
    const { x, y } = this.walker;
    return this.run.brittle.slabs.some(({ ledge, goneFor }) => {
      const way = (ledge.x + ledge.width / 2 - x) * direction;
      return goneFor !== undefined && Math.abs(ledge.y - y) < 20 && way > 0 && way < ledge.width / 2 + 50;
    });
  }

  /** One moment of the game. @returns how long it was */
  private *press(
    wanted: Direction,
    { jump = false, holdsScan = false, pulse = false, swims = 0 as Direction, isHonest = false } = {},
    /** True if somebody has already looked out for everything. */
    hasLooked = false,
  ): Play<number> {
    // Whoever stands still under a falling rock should not stand still.
    const out = wanted === 0 ? this.wayOutOfTheMark : 0;
    const direction = wanted || out;
    if (out !== 0) this.isShaken = true;
    // The same for everything that shoots through the sky. The plan can stay as it is.
    const dodge = hasLooked ? 0 : (this.eyes?.wayOut ?? 0);
    const seconds = yield {
      direction,
      jump: jump || (dodge === -1 && this.walker.standingOn !== null),
      holdsScan,
      swims: dodge || swims,
      isHonest: isHonest || this.isAtPhantomWall(direction),
      pulse: pulse || (this.isCareful && this.wantsPulse()),
    };
    const { hearts } = this.run.vitals;
    if (hearts < this.hearts || this.run.dazedFor > 0) this.isShaken = true;
    this.hearts = hearts;
    return seconds;
  }

  private isAtPhantomWall(direction: Direction): boolean {
    return this.land.terrain.walls.some(({ x, width, top }) => {
      const isBeside = this.walker.x > x - 40 && this.walker.x < x + width + 40;
      const isLeaving = direction === -1 ? this.walker.x < x - 14 : this.walker.x > x + width + 14;
      return isBeside && !(direction !== 0 && isLeaving) && this.walker.y > top;
    });
  }

  private wantsPulse(): boolean {
    const { vitals, creatures, sincePulse } = this.run;
    if (vitals.energy < ENERGY.pulse || sincePulse < PULSE.pauseSeconds + REACTION) return false;
    return creatures.some((it) => this.isThreat(it));
  }

  private isThreat({ x, y, mood, since }: Creature): boolean {
    const distance = Math.hypot(x - this.walker.x, y - this.walker.y);
    return since > REACTION && distance < PULSE.reach && THREATS.has(mood);
  }
}
