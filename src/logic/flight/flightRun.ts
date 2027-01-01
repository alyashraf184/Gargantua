import { ENERGY, HEARTS, PULSE } from '../../config/adventureTuning';
import { FLIGHT, FLIGHT_FLARE, HULL, NEAR_MISS } from '../../config/flightTuning';
import type { Stage } from '../adventure/rhythm';
import { FIRST_GEAR, type Gear } from '../adventure/gear';
import { Vitals } from '../adventure/vitals';
import type { Point } from '../lens';
import { Comets } from './comets';
import { pushAt, type Course } from './course';
import { FlareWatch } from './flareWatch';
import { Jellies } from './jellies';
import { brakeFor, leadAt, paceAt } from './pace';
import { RockField, type Rock } from './rockField';

/** What can damage the ship. */
export type FlightHarm = 'rock' | 'comet' | 'jelly' | 'flare';

/** Something that happened. The scene turns it into sounds, pictures and words. */
export type FlightEvent =
  | { kind: 'hurt'; by: FlightHarm }
  /** No plate left. */
  | { kind: 'down'; by: FlightHarm }
  | { kind: 'pulse'; broken: readonly Rock[]; happy: number }
  | { kind: 'too-tired' }
  /** Reality View has used up all energy. */
  | { kind: 'energy-empty' }
  | { kind: 'shard'; index: number }
  /** From now on, this is where the flight goes on after a crash. */
  | { kind: 'beacon'; index: number }
  | { kind: 'comet'; what: 'warns' | 'starts' }
  /** The ship has come into a stream. */
  | { kind: 'stream' }
  /** A rock went by very closely. The place is on its edge, where the ship has just been. */
  | { kind: 'near-miss'; at: Point }
  /** The ship has flown through a gate. */
  | { kind: 'gate'; index: number }
  | { kind: 'flare'; stage: Stage }
  | { kind: 'radio'; text: string }
  /** The planet is right ahead. */
  | { kind: 'arrived' };

/** What the player does in this moment. */
export interface FlightKeys {
  across: -1 | 0 | 1;
  /** Up is -1, like on the screen. */
  upDown: -1 | 0 | 1;
  /** True at the moment when the pulse key is pressed. */
  pulse: boolean;
  /** True while Reality View is on. */
  isHonest: boolean;
}

export interface FlyingShip extends Point {
  vx: number;
  vy: number;
}

interface FlightOptions {
  gear?: Gear;
  /** Shards that were found on an earlier flight. */
  shardsTaken?: readonly number[];
}

/** One flight from the star map to a planet. Pure rules: no pictures, no sound. */
export class FlightRun {
  readonly gear: Gear;
  readonly vitals: Vitals;
  readonly ship: FlyingShip = { x: FLIGHT.startX, y: 360, vx: 0, vy: 0 };
  readonly rocks: RockField;
  readonly comets: Comets;
  readonly jellies: Jellies;
  readonly flares: FlareWatch;
  readonly shardsTaken: Set<number>;
  /** How far the ship has come. */
  distance = 0;
  speed: number;
  /** How many singing stones it has passed. */
  beaconsPassed = 0;
  hasArrived = false;
  sincePulse = Infinity;
  /** Seconds left in which the keys do nothing. */
  dazedFor = 0;
  /** Nothing imagined hurts for a moment after Reality View goes off. */
  private grace = 0;
  private radioHeard = 0;
  private isInStream = false;
  private gatesPassed = 0;
  /** How hard it brakes for the flare that is coming. */
  private brake: number = FLIGHT.throttle;
  private sinceNearMiss = Infinity;
  private events: FlightEvent[] = [];

  constructor(
    readonly course: Course,
    { gear = FIRST_GEAR, shardsTaken = [] }: FlightOptions = {},
  ) {
    this.gear = gear;
    this.speed = course.speed;
    this.vitals = new Vitals(gear.plates, gear.energy);
    this.rocks = new RockField(course.rocks);
    this.comets = new Comets(course.comets);
    this.jellies = new Jellies(course.jellies);
    this.flares = new FlareWatch(course.flares);
    this.shardsTaken = new Set(shardsTaken);
  }

  /** How far a pulse of the ship reaches. */
  get pulseReach(): number {
    return this.gear.pulse.reach * HULL.pulseReach;
  }

  /** How much of the way is done, from 0 to 1. */
  get progress(): number {
    return Math.min(1, this.distance / this.course.length);
  }

  /** How far the view is ahead of the ship. Everything in the picture moves to the left by this much. */
  get lead(): number {
    return leadAt(this.speed / this.course.speed);
  }

  /** Everything that happened since the last call. */
  takeEvents(): FlightEvent[] {
    const { events } = this;
    this.events = [];
    return events;
  }

  tick(keys: FlightKeys, seconds: number): void {
    const { vitals } = this;
    if (vitals.isDown || this.hasArrived) return;
    vitals.step(seconds, false);
    this.sincePulse += seconds;
    this.sinceNearMiss += seconds;
    this.dazedFor = Math.max(0, this.dazedFor - seconds);
    this.grace = Math.max(0, this.grace - seconds);

    const isQuiet = this.flares.stage === 'quiet';
    const wanted = isQuiet ? this.course.speed * paceAt(this.ship.x) : FLIGHT.flareSpeed;
    this.speed += (wanted - this.speed) * (1 - Math.exp(-(isQuiet ? FLIGHT.throttle : this.brake) * seconds));
    this.distance += this.speed * seconds;
    this.steer(keys, seconds);
    // The pulse belongs to the imagined world, just like the rocks.
    if (keys.isHonest) this.lookClosely(seconds);
    else if (keys.pulse) this.sendPulse();
    this.moveEverything(seconds);
    this.feel(keys.isHonest);
    this.collect();
    this.passGates(keys.isHonest);
  }

  /** Reality View was switched off. */
  leaveReality(): void {
    this.grace = HEARTS.graceSeconds;
  }

  /** Back to the last singing stone, with a whole hull. */
  restart(): void {
    const { beacons } = this.course;
    this.distance = this.beaconsPassed > 0 ? beacons[this.beaconsPassed - 1].x - FLIGHT.startX : 0;
    this.speed = this.course.speed;
    Object.assign(this.ship, { x: FLIGHT.startX, y: this.course.wayAt(this.distance + FLIGHT.startX), vx: 0, vy: 0 });
    this.vitals.refill();
    this.vitals.protect(HEARTS.restartSeconds);
    this.dazedFor = 0;
    this.sincePulse = Infinity;
    this.sinceNearMiss = Infinity;
    this.gatesPassed = this.course.gates.filter((x) => x < this.shipOnTheWay.x).length;
    for (const part of [this.rocks, this.comets, this.jellies, this.flares]) part.reset(this.distance);
  }

  /** True behind a giant rock. But an imagined rock gives no real shade. */
  isInShade(isHonest: boolean): boolean {
    if (isHonest) return false;
    const { ship, distance } = this;
    return this.rocks.near.some(({ x, y, plan }) => {
      if (plan.size !== 'giant' || x - distance < ship.x) return false;
      return Math.abs(y - ship.y) < plan.radius * FLIGHT_FLARE.shadeShare;
    });
  }

  private steer({ across, upDown, isHonest }: FlightKeys, seconds: number): void {
    const { ship } = this;
    const { room, steerSpeed, response } = FLIGHT;
    const isFree = this.dazedFor === 0;
    const follow = 1 - Math.exp(-response * seconds);
    ship.vx += ((isFree ? across : 0) * steerSpeed - ship.vx) * follow;
    ship.vy += ((isFree ? upDown : 0) * steerSpeed - ship.vy) * follow;
    // The streams are imagined, too.
    const push = isHonest ? 0 : pushAt(this.course.streams, this.shipOnTheWay.x);
    if (push !== 0 && !this.isInStream) this.events.push({ kind: 'stream' });
    this.isInStream = push !== 0;
    ship.x += ship.vx * seconds;
    ship.y += (ship.vy + push) * seconds;
    if (ship.x < room.left || ship.x > room.right) ship.vx = 0;
    if (ship.y < room.top || ship.y > room.bottom) ship.vy = 0;
    ship.x = Math.min(room.right, Math.max(room.left, ship.x));
    ship.y = Math.min(room.bottom, Math.max(room.top, ship.y));
  }

  private lookClosely(seconds: number): void {
    if (!this.vitals.drain(FLIGHT.realityPerSecond, seconds)) this.events.push({ kind: 'energy-empty' });
  }

  private sendPulse(): void {
    if (this.sincePulse < PULSE.pauseSeconds) return;
    if (!this.vitals.pay(ENERGY.pulse)) {
      this.events.push({ kind: 'too-tired' });
      return;
    }
    this.sincePulse = 0;
    const broken = this.rocks.pulse(this.shipOnTheWay, this.pulseReach);
    const happy = this.jellies.pulse(this.ship, this.pulseReach);
    this.events.push({ kind: 'pulse', broken, happy });
  }

  private moveEverything(seconds: number): void {
    const { distance, ship, events } = this;
    this.rocks.step(seconds, distance);
    this.jellies.step(seconds, distance, this.speed, ship, this.lead);
    for (const what of this.comets.step(seconds, distance, ship, this.lead)) events.push({ kind: 'comet', what });
    const stage = this.flares.step(seconds, distance);
    if (stage === 'warning') this.brake = brakeFor(this.speed, this.course.speed);
    if (stage) events.push({ kind: 'flare', stage });
    const { radio } = this.course;
    while (this.radioHeard < radio.length && radio[this.radioHeard].at <= distance) {
      events.push({ kind: 'radio', text: radio[this.radioHeard++].text });
    }
  }

  private feel(isHonest: boolean): void {
    // Flares are real. Looking closely does not make them go away.
    if (this.flares.stage === 'here' && !this.isInShade(isHonest)) this.hurt('flare');
    if (isHonest || this.grace > 0) return;
    const rock = this.rocks.touching(this.shipOnTheWay);
    if (rock) this.hurt('rock', rock.y);
    this.dodge();
    if (this.comets.isTouching(this.ship)) this.hurt('comet');
    if (this.jellies.isTouching(this.ship)) this.hurt('jelly');
  }

  /** A rock that goes by very closely gives a little energy, but not many times in a row. */
  private dodge(): void {
    const { vitals, shipOnTheWay: here } = this;
    const rock = this.rocks.grazing(here);
    if (!rock || vitals.isSafe || this.sinceNearMiss < NEAR_MISS.pauseSeconds) return;
    this.sinceNearMiss = 0;
    vitals.energy = Math.min(vitals.mostEnergy, vitals.energy + NEAR_MISS.energy);
    const side = Math.atan2(here.y - rock.y, here.x - rock.x);
    const { radius } = rock.plan;
    this.events.push({ kind: 'near-miss', at: { x: rock.x + Math.cos(side) * radius, y: rock.y + Math.sin(side) * radius } });
  }

  private hurt(by: FlightHarm, fromY = this.ship.y - 1): void {
    if (!this.vitals.hurt()) return;
    const { ship } = this;
    this.dazedFor = HULL.dazedSeconds;
    ship.vx = -HULL.knockSpeed;
    ship.vy = ship.y < fromY ? -HULL.knockSpeed : HULL.knockSpeed;
    this.events.push({ kind: this.vitals.isDown ? 'down' : 'hurt', by });
  }

  private collect(): void {
    const { course, shardsTaken, vitals } = this;
    const here = this.shipOnTheWay;
    course.shards.forEach(({ x, y }, index) => {
      if (shardsTaken.has(index) || Math.hypot(x - here.x, y - here.y) > FLIGHT.shardReach) return;
      shardsTaken.add(index);
      this.events.push({ kind: 'shard', index });
    });
    const next = course.beacons[this.beaconsPassed];
    if (next && here.x >= next.x && !vitals.isDown) {
      vitals.mend();
      this.events.push({ kind: 'beacon', index: this.beaconsPassed++ });
    }
    if (this.distance >= course.length) {
      this.hasArrived = true;
      this.events.push({ kind: 'arrived' });
    }
  }

  /** In Reality View there is no gate, and right after a hit nobody wants to celebrate. */
  private passGates(isHonest: boolean): void {
    const next = this.course.gates[this.gatesPassed];
    if (next === undefined || this.shipOnTheWay.x < next) return;
    const index = this.gatesPassed++;
    if (!isHonest && !this.vitals.isSafe) this.events.push({ kind: 'gate', index });
  }

  /** The ship, measured along the way like the rocks. */
  private get shipOnTheWay(): Point {
    return { x: this.ship.x + this.distance, y: this.ship.y };
  }
}
