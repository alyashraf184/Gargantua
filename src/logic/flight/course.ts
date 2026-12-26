import { FLIGHT, FLIGHT_FLARE, ROCKS } from '../../config/flightTuning';
import type { FlightPart, FlightPlan, RockSize } from '../../data/flight';
import type { Point } from '../lens';
import { gapTo } from './shipShape';

/**
 * Turns a flight plan into a real course: every rock, comet and shard gets its
 * place.
 *
 * The trick: the builder draws a free way first, a line that winds up and down.
 * Then it fills the space around that line. So there is always a way through,
 * no matter what the dice say.
 *
 * All x positions are pixels along the way. The ship meets something when it has
 * come this far, not when the thing shows up on the screen.
 */

export interface RockPlan extends Point {
  size: RockSize;
  radius: number;
  /** It flies up or down while it comes closer: pixels for every pixel of the way. */
  drift?: number;
  /** It moves up and down by this much. Exactly here when it meets the ship. */
  swing?: number;
  /** It is a tooth of a mouth that closes by this much. Wide open when it meets the ship. */
  bite?: number;
  /** The only things that close the way, and what opens it again. */
  opensWith?: 'pulse' | 'reality';
  /** A number for its looks, from 0 to 1. */
  look: number;
}

export interface CometPlan {
  /** The ship has come this far when the warning begins. */
  at: number;
}

/** A stream across the way, from the top of the picture to the bottom. */
export interface StreamPlan {
  from: number;
  to: number;
  /** Below zero it pushes up, like on the screen. */
  push: number;
}

export interface FlarePlace {
  /** The ship has come this far when the warning begins. */
  at: number;
}

export interface RadioPlan {
  at: number;
  text: string;
}

export interface Course {
  /** The ship has come this far when the planet is right ahead. */
  length: number;
  /** Pixels per second, while there is no flare. */
  speed: number;
  /** Singing stones between the legs. Each one is a checkpoint. */
  beacons: readonly Point[];
  /** Where the gates are along the way. */
  gates: readonly number[];
  rocks: readonly RockPlan[];
  comets: readonly CometPlan[];
  streams: readonly StreamPlan[];
  flares: readonly FlarePlace[];
  jellies: readonly Point[];
  shards: readonly Point[];
  radio: readonly RadioPlan[];
  /** Height of the free way at this place. */
  wayAt(x: number): number;
}

/** The free way stays inside these heights. */
const WAY = { top: 178, middle: 360, bottom: 542 } as const;
/** It never climbs or falls more than this many pixels for every pixel of the way. */
const STEEPEST = 0.58;
/** Free space around the ship while it follows the way. */
const ROOM = 46;
/** Nothing at all comes in the first moments, between two parts, around a singing stone, and at the end. */
const FIRST_REST = 1050;
const PART_REST = 260;
const STONE_REST = 480;
const LAST_REST = 900;
/** Rocks are placed from above the picture to below it. */
const EDGE = { top: -30, bottom: 750 } as const;
/** A message is read while the part it is about comes into view. */
const SEEN_FROM = 1000;

const TURN_LENGTH = 440;
/** The way to the first gate, and from one gate to the next. */
const GATE = { first: 440, apart: 640 } as const;
const JELLY_LENGTH = 720;
/** Free way before a curtain, to get ready, and behind it. */
const CURTAIN = { before: 260, after: 140 } as const;
/** How wide a stream is, how far it is to the next one, and how softly it begins and ends. */
const STREAM = { width: 430, apart: 330, soft: 80 } as const;

/** Moving gates need this many pixels of the way for one round. */
const SWING_LENGTH = 1300;
/** The same for gates that open and close. */
const BITE_LENGTH = 860;

/**
 * Where a rock is after the ship has come this far. It only depends on the way,
 * never on the clock, so a flight is the same every time.
 */
export function rockAt({ x, y, drift = 0, swing = 0, bite = 0 }: RockPlan, distance: number): Point {
  const ahead = x - FLIGHT.startX - distance;
  const swung = swing * (Math.cos((ahead / SWING_LENGTH) * Math.PI * 2) - 1);
  const bitten = (bite * (1 - Math.cos((ahead / BITE_LENGTH) * Math.PI * 2))) / 2;
  return { x, y: y + drift * ahead + swung + bitten };
}

/** How fast the streams push a ship that is here. */
export function pushAt(streams: readonly StreamPlan[], x: number): number {
  const stream = streams.find(({ from, to }) => x > from && x < to);
  return stream ? stream.push * Math.min(1, (x - stream.from) / STREAM.soft, (stream.to - x) / STREAM.soft) : 0;
}

/** The smallest gap between a rock and a ship that follows the free way. */
export function gapOnTheWay(rock: RockPlan, wayAt: (x: number) => number, step = 10): number {
  let smallest = Infinity;
  const near = rock.radius + 90;
  for (let ahead = -near; ahead <= near; ahead += step) {
    const x = rock.x + ahead;
    const { y } = rockAt(rock, x - FLIGHT.startX);
    smallest = Math.min(smallest, gapTo({ x, y: wayAt(x) }, rock.x, y, rock.radius));
  }
  return smallest;
}

/**
 * How far the ship gets while it brakes for a flare, until the star bursts.
 *
 * @param speed how fast it was before
 */
export function brakingWay(speed: number, seconds: number): number {
  const { flareSpeed, throttle } = FLIGHT;
  return flareSpeed * seconds + ((speed - flareSpeed) / throttle) * (1 - Math.exp(-throttle * seconds));
}

export function buildCourse(plan: FlightPlan, random: () => number): Course {
  return new CourseBuilder(FLIGHT.cruiseSpeed * plan.pace, random).build(plan);
}

type PartOf<Kind extends FlightPart['kind']> = Extract<FlightPart, { kind: Kind }>;

class CourseBuilder {
  /** Corners of the free way. In between, it is a smooth curve. */
  private readonly way: Point[] = [{ x: 0, y: WAY.middle }];
  private readonly rocks: RockPlan[] = [];
  private readonly comets: CometPlan[] = [];
  private readonly streams: StreamPlan[] = [];
  private readonly flares: FlarePlace[] = [];
  private readonly jellies: Point[] = [];
  private readonly shards: Point[] = [];
  private readonly radio: RadioPlan[] = [];
  private readonly beacons: Point[] = [];
  private readonly gates: number[] = [];

  constructor(
    private readonly speed: number,
    private readonly random: () => number,
  ) {}

  build({ legs }: FlightPlan): Course {
    this.goOn(FLIGHT.startX);
    legs.forEach((leg, i) => {
      const { x, y } = this.end;
      if (i > 0) this.beacons.push({ x, y });
      this.radio.push({ at: x - FLIGHT.startX + 60, text: leg.radio });
      this.goOn(i === 0 ? FIRST_REST : STONE_REST);
      for (const part of leg.parts) this.addPart(part);
      this.goOn(STONE_REST - PART_REST);
    });
    this.goOn(LAST_REST - STONE_REST);
    const { speed, rocks, comets, streams, flares, jellies, shards, beacons, gates } = this;
    const radio = this.radio.sort((a, b) => a.at - b.at);
    const length = this.end.x - FLIGHT.startX;
    const wayAt = (x: number): number => this.wayAt(x);
    return { length, speed, beacons, gates, rocks, comets, streams, flares, jellies, shards, radio, wayAt };
  }

  private addPart(part: FlightPart): void {
    const { x } = this.end;
    if (part.radio) this.radio.push({ at: x - FLIGHT.startX - SEEN_FROM, text: part.radio });
    const shard = this.place(part);
    if (part.shard) this.shards.push(shard);
    this.goOn(PART_REST);
  }

  /** @returns a good place for a shard */
  private place(part: FlightPart): Point {
    switch (part.kind) {
      case 'rocks':
        return this.addRocks(part);
      case 'gates':
        return this.addGates(part);
      case 'tunnel':
        return this.addTunnel(part);
      case 'crumbs':
      case 'wall':
        return this.addCurtain(part);
      case 'comets':
        return this.addComets(part);
      case 'streams':
        return this.addStreams(part);
      case 'flare':
        return this.addFlare();
      case 'jellies':
        return this.addJellies(part);
    }
  }

  /* ---------- the free way ---------- */

  private get end(): Point {
    return this.way[this.way.length - 1];
  }

  private goOn(length: number, y = this.end.y): void {
    this.way.push({ x: this.end.x + length, y });
  }

  /** The way turns up or down. @param least it has to change by at least this much */
  private turn(length: number, least: number): void {
    const { y } = this.end;
    // The middle of a smooth curve is 1.5 times as steep as a straight line.
    const most = Math.max(least, (length * STEEPEST) / 1.5);
    const change = this.between(least, most) * (this.random() < 0.5 ? -1 : 1);
    const isInside = y + change > WAY.top && y + change < WAY.bottom;
    const next = isInside ? y + change : y - change;
    this.goOn(length, Math.min(WAY.bottom, Math.max(WAY.top, next)));
  }

  private wayAt(x: number): number {
    const { way } = this;
    let [low, high] = [0, way.length - 1];
    if (x >= way[high].x) return way[high].y;
    while (high - low > 1) {
      const middle = (low + high) >> 1;
      if (way[middle].x <= x) low = middle;
      else high = middle;
    }
    const [from, to] = [way[low], way[high]];
    const t = Math.max(0, (x - from.x) / (to.x - from.x));
    return from.y + (to.y - from.y) * t * t * (3 - 2 * t);
  }

  /* ---------- rocks ---------- */

  private addRocks({ length, density, sizes, drift }: PartOf<'rocks'>): Point {
    const from = this.end.x;
    const turns = Math.max(1, Math.round(length / TURN_LENGTH));
    const missed: Point[] = [];
    for (let i = 0; i < turns; i++) {
      const { y } = this.end;
      this.turn(length / turns, 95);
      // Here is where the ship would be if nobody steered.
      missed.push({ x: this.end.x - this.between(0, 60), y });
    }
    const biggest = sizes[sizes.length - 1];
    for (const place of missed) this.tryRock(biggest, place) || this.tryRock(sizes[0], place);
    const count = Math.round((length / 1000) * density);
    for (let i = 0; i < count; i++) {
      for (let attempt = 0; attempt < 14; attempt++) {
        const x = from + ((i + this.random()) / count) * length;
        const y = this.between(EDGE.top, EDGE.bottom);
        if (this.tryRock(this.pick(sizes), { x, y }, drift)) break;
      }
    }
    return this.shardBesideTheWay(from + length * 0.55);
  }

  private addGates({ count, gap, swing = 0, bite = 0 }: PartOf<'gates'>): Point {
    for (let i = 0; i < count; i++) {
      this.turn(i === 0 ? GATE.first : GATE.apart, 120);
      this.gates.push(this.end.x);
      // Every second one moves the other way around.
      this.addColumn(this.end, gap, { swing: i % 2 === 0 ? swing : -swing, bite });
    }
    return this.shardBesideTheWay(this.end.x - GATE.apart / 2);
  }

  /** Rocks from the top of the picture to the bottom, with one hole. */
  private addColumn({ x, y }: Point, gap: number, { swing, bite }: { swing: number; bite: number }): void {
    for (const side of [-1, 1]) {
      // A gate that moves has to be longer, or its end would show up.
      const more = Math.abs(swing) * 2 + bite;
      const [top, bottom] = [EDGE.top - more, EDGE.bottom + more];
      for (let edge = y + (side * gap) / 2; edge > top && edge < bottom; ) {
        const rock = this.makeRock(this.random() < 0.55 ? 'medium' : 'large', { x: x + this.between(-14, 14), y });
        rock.y = edge + side * rock.radius;
        this.rocks.push({ ...rock, ...(swing && { swing }), ...(bite && { bite: -side * bite }) });
        edge += side * rock.radius * 1.84;
      }
    }
  }

  private addTunnel({ length, width }: PartOf<'tunnel'>): Point {
    const from = this.end.x;
    const turns = Math.max(2, Math.round(length / 380));
    for (let i = 0; i < turns; i++) this.turn(length / turns, 70);
    for (const side of [-1, 1]) {
      for (let x = from + 90; x < from + length - 60; ) {
        const rock = this.makeRock(this.random() < 0.5 ? 'medium' : 'large', { x, y: 0 });
        rock.y = this.wayAt(x) + side * (width / 2 + rock.radius);
        // Where the cave bends, its walls would come too close.
        while (gapOnTheWay(rock, (at) => this.wayAt(at)) < width / 2 - 22) rock.y += side * 6;
        this.rocks.push(rock);
        // More rock behind the wall, so that it looks thick.
        const behind = this.makeRock('large', { x: x + this.between(-20, 20), y: 0 });
        behind.y = rock.y + side * (rock.radius + behind.radius * 0.8);
        this.rocks.push(behind);
        x += rock.radius * 1.55;
      }
    }
    return { x: from + length * 0.5, y: this.wayAt(from + length * 0.5) };
  }

  /** Closed from top to bottom. */
  private addCurtain({ kind }: PartOf<'crumbs' | 'wall'>): Point {
    this.goOn(CURTAIN.before);
    const { x: middle, y } = this.end;
    this.goOn(CURTAIN.after);
    const isWall = kind === 'wall';
    const size: RockSize = isWall ? 'large' : 'small';
    const apart = isWall ? 84 : 36;
    const columns = isWall ? 2 : 3;
    for (let column = 0; column < columns; column++) {
      const x = middle + (column - (columns - 1) / 2) * apart;
      const late = column % 2 === 0 ? 0 : apart / 2;
      for (let at = EDGE.top + late; at < EDGE.bottom; at += apart) {
        const place = { x: x + this.between(-6, 6), y: at + this.between(-4, 4) };
        this.rocks.push({ ...this.makeRock(size, place), opensWith: isWall ? 'reality' : 'pulse' });
      }
    }
    // Right in the middle of it: whoever opens the way gets it.
    return { x: middle, y };
  }

  /* ---------- everything else ---------- */

  private addComets({ count, apart }: PartOf<'comets'>): Point {
    const from = this.end.x;
    for (let i = 0; i < count; i++) {
      this.turn(apart, 60);
      this.comets.push({ at: from + i * apart - FLIGHT.startX });
    }
    this.scatter(from, count * apart, 3);
    return this.shardBesideTheWay(from + apart * (count - 0.5));
  }

  /** The way stays level inside a stream. Whoever does not steer gets carried into a rock. */
  private addStreams({ count, push }: PartOf<'streams'>): Point {
    const from = this.end.x;
    let side = this.random() < 0.5 ? -1 : 1;
    for (let i = 0; i < count; i++) {
      this.turn(STREAM.apart, 80);
      const { x, y } = this.end;
      this.goOn(STREAM.width);
      this.streams.push({ from: x, to: x + STREAM.width, push: push * side });
      this.tryRock('large', { x: x + STREAM.width - 30, y: y + side * 165 }, undefined, 88);
      side = -side;
    }
    this.goOn(STREAM.apart / 2);
    this.scatter(from, this.end.x - from, 4);
    return this.shardBesideTheWay(from + (STREAM.apart + STREAM.width) * (count - 0.3));
  }

  private addJellies({ count }: PartOf<'jellies'>): Point {
    const from = this.end.x;
    for (let i = 0; i < count; i++) {
      this.turn(JELLY_LENGTH, 80);
      const { x, y } = this.end;
      const side = y > WAY.middle ? -1 : 1;
      this.jellies.push({ x: x - JELLY_LENGTH * 0.3, y: y + side * this.between(110, 190) });
    }
    this.scatter(from, count * JELLY_LENGTH, 3.2);
    return this.shardBesideTheWay(from + JELLY_LENGTH * (count - 0.4));
  }

  /**
   * Two giants that are right ahead when the star bursts. The way leads into the
   * shade of one of them, and then around it.
   */
  private addFlare(): Point {
    const { warningSeconds, hereSeconds, giantX } = FLIGHT_FLARE;
    const { x: start, y } = this.end;
    const at = start - FLIGHT.startX;
    const burnsAt = start + brakingWay(this.speed, warningSeconds);
    const isOverAt = burnsAt + FLIGHT.flareSpeed * hereSeconds;
    const giantAt = burnsAt + giantX - FLIGHT.startX;
    this.flares.push({ at });

    // From far up or down, only the shade on the same side is close enough.
    const isUpper = Math.abs(y - WAY.middle) > 60 ? y < WAY.middle : this.random() < 0.5;
    const [first, second] = isUpper ? [180, 540] : [540, 180];
    const inward = first < WAY.middle ? 1 : -1;
    const giant = this.makeRock('giant', { x: giantAt, y: first });
    this.rocks.push(giant, this.makeRock('giant', { x: giantAt + this.between(90, 150), y: second }));
    // Into the shade, a bit off its middle, so that the way out is shorter.
    const shade = first + inward * 44;
    this.goOn(burnsAt - 160 - start, shade);
    this.goOn(isOverAt + 20 - this.end.x, shade);
    // And out between the two.
    this.goOn(giantAt - giant.radius - 30 - this.end.x, WAY.middle);
    this.goOn(giant.radius * 2 + 260);
    return { x: burnsAt + 70, y: shade };
  }

  /** A few loose rocks, so that the picture is never empty. */
  private scatter(from: number, length: number, density: number): void {
    const count = Math.round((length / 1000) * density);
    for (let i = 0; i < count; i++) {
      for (let attempt = 0; attempt < 14; attempt++) {
        const place = { x: from + ((i + this.random()) / count) * length, y: this.between(EDGE.top, EDGE.bottom) };
        if (this.tryRock(this.random() < 0.6 ? 'small' : 'medium', place, undefined, 88)) break;
      }
    }
  }

  /** Off the way, so that you have to want it. */
  private shardBesideTheWay(x: number): Point {
    const wayY = this.wayAt(x);
    let best: Point = { x, y: wayY };
    let bestRoom = this.roomAt(best);
    for (const offset of [100, -100, 80, -80, 60, -60]) {
      const y = wayY + offset;
      if (y < FLIGHT.room.top + 20 || y > FLIGHT.room.bottom - 20) continue;
      const room = this.roomAt({ x, y });
      if (room > 40) return { x, y };
      if (room > bestRoom) [best, bestRoom] = [{ x, y }, room];
    }
    return best;
  }

  /** Free space around a spot. */
  private roomAt({ x, y }: Point): number {
    return Math.min(
      ...this.rocks
        .filter((rock) => Math.abs(rock.x - x) < 300)
        .map((rock) => Math.hypot(rock.x - x, rock.y - y) - rock.radius),
    );
  }

  private makeRock(size: RockSize, { x, y }: Point, drift?: number): RockPlan {
    const [smallest, largest] = ROCKS[size];
    const rock: RockPlan = { size, x, y, radius: this.between(smallest, largest), look: this.random() };
    return drift ? { ...rock, drift } : rock;
  }

  /** Puts a rock here, but only if it leaves the way and the other rocks alone. */
  private tryRock(size: RockSize, place: Point, drift?: number, room: number = ROOM): boolean {
    const rock = this.makeRock(size, place, drift);
    if (gapOnTheWay(rock, (x) => this.wayAt(x)) < room) return false;
    const isTaken = this.rocks.some(
      (other) => Math.hypot(other.x - rock.x, other.y - rock.y) < other.radius + rock.radius + 10,
    );
    if (!isTaken) this.rocks.push(rock);
    return !isTaken;
  }

  private between(low: number, high: number): number {
    return low + (high - low) * this.random();
  }

  private pick<T>(items: readonly T[]): T {
    return items[Math.floor(this.random() * items.length)];
  }
}
