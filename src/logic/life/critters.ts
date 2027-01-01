import { clamp01 } from '../ease';
import type { OpenGround } from './openGround';

/**
 * Small animals that nobody has to fight. They only make a world feel alive: they notice
 * you, and each kind has its own opinion about that. No pictures are made here.
 */

/** The explorer, as far as an animal cares. */
export interface Visitor {
  x: number;
  y: number;
  /** Pixels per second. */
  vx: number;
  facing: -1 | 1;
  /** Somebody who drinks tea hurts nobody. So nobody is shy, and some of them even come closer. */
  isAtTea?: boolean | undefined;
}

/** Something sudden: a pulse, or a heavy landing. */
export interface Fright {
  x: number;
  y: number;
  /** Everybody within this distance gets a scare. */
  reach: number;
}

export type Chance = () => number;

/** What somebody could hear in this moment. */
export type Peep = 'flutter' | 'squeak' | 'hop';

export interface Critter {
  /** @returns a sound, if it makes one right now */
  step(seconds: number, visitor: Visitor, fright?: Fright): Peep | undefined;
}

const distance = (a: { x: number; y: number }, b: { x: number; y: number }): number => Math.hypot(a.x - b.x, a.y - b.y);
const isScaredBy = (it: { x: number; y: number }, fright: Fright | undefined): boolean =>
  fright !== undefined && distance(it, fright) < fright.reach;

/* ---- Birds: they sit together, fly up together, and come back when all is quiet ---- */

export interface Bird {
  x: number;
  y: number;
  vx: number;
  vy: number;
  facing: -1 | 1;
  mood: 'sitting' | 'startled' | 'flying' | 'landing';
  /** Where in the beat of its wings it is. */
  beat: number;
  /** Its own place on the ground. */
  readonly seat: { x: number; y: number };
  /** Seconds until it notices, while it is startled. */
  wait: number;
  /** Every one of them has its own place in the flock. */
  readonly turn: number;
}

const FLOCK = {
  /** They let nobody come closer than this. */
  shy: 128,
  shyUp: 190,
  /** They circle this high above their place, and this wide. */
  height: 250,
  wide: 150,
  speed: 250,
  /** They stay up there for at least so many seconds. */
  flies: 5,
  /** They only come back if you are farther away than this. */
  quiet: 300,
};

export class Flock implements Critter {
  readonly birds: Bird[];
  private flownFor = 0;
  private side: -1 | 1 = 1;

  constructor(
    readonly x: number,
    count: number,
    ground: OpenGround,
    chance: Chance,
  ) {
    const seats: number[] = [];
    // The closest free places around the middle, with room between two of them.
    for (let away = 0; seats.length < count && away < 260; away += 5) {
      for (const side of [-1, 1]) {
        const at = x + away * side + (chance() - 0.5) * 6;
        if (seats.length < count && ground.isOpen(at) && seats.every((seat) => Math.abs(seat - at) > 19)) seats.push(at);
      }
    }
    this.birds = seats.map((at) => ({
      x: at,
      y: ground.groundY(at),
      vx: 0,
      vy: 0,
      facing: chance() < 0.5 ? -1 : 1,
      mood: 'sitting',
      beat: chance(),
      seat: { x: at, y: ground.groundY(at) },
      wait: 0,
      turn: chance(),
    }));
  }

  step(seconds: number, visitor: Visitor, fright?: Fright): Peep | undefined {
    const { birds } = this;
    const isClose = birds.some(
      (bird) =>
        bird.mood === 'sitting' &&
        ((!visitor.isAtTea && Math.abs(bird.x - visitor.x) < FLOCK.shy && Math.abs(bird.y - visitor.y) < FLOCK.shyUp) || isScaredBy(bird, fright)),
    );
    let peep: Peep | undefined;
    if (isClose) {
      this.flownFor = 0;
      const from = fright?.x ?? visitor.x;
      this.side = this.x >= from ? 1 : -1;
      // The closest one notices it first, and the others follow, like a wave.
      for (const bird of birds) {
        if (bird.mood !== 'sitting') continue;
        bird.mood = 'startled';
        bird.wait = Math.min(0.5, Math.abs(bird.x - from) / 620);
      }
      peep = 'flutter';
    }
    if (birds.some(({ mood }) => mood === 'flying')) this.flownFor += seconds;
    const isFree = visitor.isAtTea || birds.every(({ seat }) => Math.abs(seat.x - visitor.x) > FLOCK.quiet);
    const isQuiet = this.flownFor > FLOCK.flies && isFree;
    for (const bird of birds) this.move(bird, seconds, isQuiet);
    return peep;
  }

  private move(bird: Bird, seconds: number, isQuiet: boolean): void {
    switch (bird.mood) {
      case 'sitting':
        return;
      case 'startled':
        bird.wait -= seconds;
        if (bird.wait > 0) return;
        bird.mood = 'flying';
        bird.vx = this.side * (110 + bird.turn * 90);
        bird.vy = -230 - bird.turn * 90;
        return;
      case 'flying': {
        if (isQuiet) bird.mood = 'landing';
        // Everybody flies along the same wide loop, but not at the same place.
        const angle = this.flownFor * 1.05 + bird.turn * 1.5;
        const middle = this.x + this.side * 90;
        const goal = {
          x: middle + Math.cos(angle) * FLOCK.wide * (0.75 + bird.turn * 0.5) * this.side,
          y: bird.seat.y - FLOCK.height + Math.sin(angle * 2) * 34 + (bird.turn - 0.5) * 70,
        };
        this.steer(bird, goal, seconds, 2.6);
        break;
      }
      case 'landing': {
        this.steer(bird, bird.seat, seconds, 3.4);
        if (distance(bird, bird.seat) < 7) {
          Object.assign(bird, { ...bird.seat, vx: 0, vy: 0, mood: 'sitting' });
          return;
        }
        break;
      }
    }
    // It works harder on the way up, and only glides on the way down.
    bird.beat = (bird.beat + seconds * (bird.vy < 0 ? 5.4 : 2.6)) % 1;
    if (Math.abs(bird.vx) > 12) bird.facing = bird.vx > 0 ? 1 : -1;
  }

  private steer(bird: Bird, goal: { x: number; y: number }, seconds: number, eager: number): void {
    const [dx, dy] = [goal.x - bird.x, goal.y - bird.y];
    const away = Math.hypot(dx, dy) || 1;
    // Slower right before the goal, or it would fly past it again and again.
    const speed = Math.min(FLOCK.speed, away * 2.4 + 16);
    const share = 1 - Math.exp(-eager * seconds);
    bird.vx += ((dx / away) * speed - bird.vx) * share;
    bird.vy += ((dy / away) * speed - bird.vy) * share;
    bird.x += bird.vx * seconds;
    bird.y += bird.vy * seconds;
  }
}

/* ---- Fish: a school that swims around, scatters, and gets curious when you rest ---- */

export interface Fish {
  x: number;
  y: number;
  vx: number;
  vy: number;
  readonly turn: number;
  beat: number;
}

const SCHOOL = { shy: 86, speed: 74, flees: 330, curious: 150, restsAfter: 1.6 };

export class School implements Critter {
  readonly fish: Fish[];
  private time = 0;
  private restedFor = 0;

  /** @param room the highest and the lowest place where they may swim */
  constructor(
    private readonly home: { x: number; y: number },
    count: number,
    private readonly room: { top: number; bottom: (x: number) => number },
    chance: Chance,
  ) {
    this.fish = Array.from({ length: count }, () => ({
      x: home.x + (chance() - 0.5) * 120,
      y: home.y + (chance() - 0.5) * 60,
      vx: 0,
      vy: 0,
      turn: chance(),
      beat: chance(),
    }));
  }

  step(seconds: number, visitor: Visitor, fright?: Fright): Peep | undefined {
    this.time += seconds;
    this.restedFor = Math.abs(visitor.vx) < 24 ? this.restedFor + seconds : 0;
    const { home, room, time } = this;
    const isCurious = this.restedFor > SCHOOL.restsAfter && distance(visitor, home) < 420;
    const middle = isCurious ? { x: visitor.x, y: visitor.y - 40 } : home;
    let peep: Peep | undefined;
    for (const fish of this.fish) {
      const angle = time * (isCurious ? 0.9 : 0.5) + fish.turn * Math.PI * 2;
      const wide = isCurious ? SCHOOL.curious * (0.7 + fish.turn * 0.4) : 74 + fish.turn * 70;
      const goal = { x: middle.x + Math.cos(angle) * wide, y: middle.y + Math.sin(angle * 1.3) * wide * 0.36 };
      let speed = SCHOOL.speed;
      const away = distance(fish, visitor);
      const isScared = (away < SCHOOL.shy && !isCurious) || isScaredBy(fish, fright);
      if (isScared) {
        const from = fright && isScaredBy(fish, fright) ? fright : visitor;
        const far = distance(fish, from) || 1;
        fish.vx += ((fish.x - from.x) / far) * SCHOOL.flees * 0.5;
        fish.vy += ((fish.y - from.y) / far) * SCHOOL.flees * 0.3;
        speed = SCHOOL.flees;
        peep = fright ? 'flutter' : undefined;
      }
      const [dx, dy] = [goal.x - fish.x, goal.y - fish.y];
      const far = Math.hypot(dx, dy) || 1;
      const share = 1 - Math.exp(-(isScared ? 0.8 : 1.9) * seconds);
      fish.vx += ((dx / far) * Math.min(speed, far * 1.6) - fish.vx) * share;
      fish.vy += ((dy / far) * Math.min(speed, far * 1.6) - fish.vy) * share;
      const pace = Math.hypot(fish.vx, fish.vy);
      if (pace > SCHOOL.flees) {
        fish.vx *= SCHOOL.flees / pace;
        fish.vy *= SCHOOL.flees / pace;
      }
      fish.x += fish.vx * seconds;
      fish.y = Math.min(room.bottom(fish.x), Math.max(room.top, fish.y + fish.vy * seconds));
      fish.beat = (fish.beat + seconds * (1.4 + pace / 60)) % 1;
    }
    return peep;
  }
}

/* ---- Somebody who lives in a hole and looks out of it ---- */

const PEEKER = { sees: 430, shy: 104, waits: [0.9, 2.4], rises: 2.4, ducks: 13 };

export class Peeker implements Critter {
  /** How far it is out of its hole, from 0 to 1. */
  up = 0;
  /** Where it looks: -1 is left, and 1 is right. */
  look = 0;
  isBlinking = false;
  private wait: number;
  private outFor = 0;
  readonly y: number;

  constructor(
    readonly x: number,
    ground: OpenGround,
    private readonly chance: Chance,
  ) {
    this.y = ground.groundY(x);
    this.wait = chance() * 2;
  }

  step(seconds: number, visitor: Visitor, fright?: Fright): Peep | undefined {
    const away = distance(this, visitor);
    const isScared = (away < PEEKER.shy && !visitor.isAtTea) || isScaredBy(this, fright);
    const wasOut = this.up > 0.3;
    let peep: Peep | undefined;
    if (isScared) {
      if (this.wait <= 0 && wasOut) peep = 'squeak';
      const [least, most] = PEEKER.waits;
      this.wait = least + this.chance() * (most - least);
      this.outFor = 0;
    } else {
      this.wait -= seconds;
    }
    const mayLook = this.wait <= 0 && away < PEEKER.sees;
    this.outFor = mayLook ? this.outFor + seconds : 0;
    // First only the eyes. If nothing happens, it comes out completely.
    const goal = mayLook ? (this.outFor < 1.1 ? 0.42 : 1) : 0;
    this.up += (goal - this.up) * (1 - Math.exp(-(goal < this.up ? PEEKER.ducks : PEEKER.rises) * seconds));
    this.up = clamp01(this.up);
    const wanted = Math.max(-1, Math.min(1, (visitor.x - this.x) / 130));
    this.look += (wanted - this.look) * (1 - Math.exp(-7 * seconds));
    this.isBlinking = this.outFor % 3.4 > 3.24;
    return peep;
  }
}

/* ---- Shy friends: they follow you, but never while you look ---- */

const SHADOW = { near: 74, far: 560, leash: 620, hop: 27, high: 15, seconds: 0.34, steepest: 24 };

export class Shadow implements Critter {
  x: number;
  y: number;
  facing: -1 | 1 = 1;
  mood: 'waiting' | 'hopping' | 'frozen' = 'waiting';
  /** How far the current hop is, from 0 to 1. */
  hop = 0;
  /** How high it is above the ground. */
  height = 0;
  private from = 0;
  private to = 0;
  private pause = 0;
  private readonly home: number;

  constructor(
    x: number,
    private readonly ground: OpenGround,
    private readonly chance: Chance,
  ) {
    this.x = x;
    this.home = x;
    this.y = ground.groundY(x);
  }

  step(seconds: number, visitor: Visitor, fright?: Fright): Peep | undefined {
    if (this.mood === 'hopping') {
      this.hop = Math.min(1, this.hop + seconds / SHADOW.seconds);
      this.x = this.from + (this.to - this.from) * this.hop;
      this.y = this.ground.groundY(this.x);
      this.height = 4 * this.hop * (1 - this.hop) * SHADOW.high;
      if (this.hop < 1) return undefined;
      this.mood = 'waiting';
      this.height = 0;
      this.pause = 0.08 + this.chance() * 0.34;
    }
    const dx = visitor.x - this.x;
    const isWatched = Math.sign(-dx) === visitor.facing && Math.abs(dx) < SHADOW.far;
    const isScared = (Math.abs(dx) < SHADOW.near * 0.6 && !visitor.isAtTea) || isScaredBy(this, fright);
    this.pause -= seconds;
    // Caught! It pretends to be a snowball, unless you come too close.
    if (isWatched && !isScared && !visitor.isAtTea) {
      this.mood = 'frozen';
      return undefined;
    }
    this.mood = 'waiting';
    if (this.pause > 0 && !isScared) return undefined;
    const isFar = Math.abs(dx) > SHADOW.near && Math.abs(dx) < SHADOW.far;
    if (!isScared && !isFar) return undefined;
    this.facing = (isScared ? -Math.sign(dx) || 1 : Math.sign(dx)) as -1 | 1;
    const to = this.x + this.facing * SHADOW.hop * (0.8 + this.chance() * 0.4);
    const isWayFree =
      this.ground.isOpen(to) &&
      Math.abs(to - this.home) < SHADOW.leash &&
      Math.abs(this.ground.groundY(to) - this.y) < SHADOW.steepest;
    if (!isWayFree) {
      this.pause = 0.4;
      return undefined;
    }
    Object.assign(this, { mood: 'hopping', hop: 0, from: this.x, to });
    return 'hop';
  }
}

/* ---- A pebble that turns out to have legs ---- */

const RUNNER = { shy: 92, speed: 150, runs: [130, 240], leash: 380 };
/** It comes to your tea on tiptoe, from this far away, and stops this close to you. */
const GUEST = { from: 620, until: 128, speed: 46 };

export class Runner implements Critter {
  x: number;
  y: number;
  facing: -1 | 1 = 1;
  /** 0 is a pebble, and at 1 it stands on its legs. */
  stands = 0;
  /** Where in a step it is. */
  stride = 0;
  private left = 0;
  private readonly home: number;

  constructor(
    x: number,
    private readonly ground: OpenGround,
    private readonly chance: Chance,
  ) {
    this.x = x;
    this.home = x;
    this.y = ground.groundY(x);
  }

  get isRunning(): boolean {
    return this.left > 0;
  }

  step(seconds: number, visitor: Visitor, fright?: Fright): Peep | undefined {
    let peep: Peep | undefined;
    const dx = this.x - visitor.x;
    if (visitor.isAtTea && this.left <= 0 && !isScaredBy(this, fright)) {
      this.visit(-dx, seconds);
      return undefined;
    }
    const isScared = (Math.abs(dx) < RUNNER.shy && Math.abs(this.y - visitor.y) < 110) || isScaredBy(this, fright);
    if (isScared && this.left <= 0) {
      const [least, most] = RUNNER.runs;
      this.left = least + this.chance() * (most - least);
      this.facing = dx >= 0 ? 1 : -1;
      // Too far away from home, or no way there: then it runs past you, which is very brave.
      if (!this.isFree(this.facing)) this.facing = this.facing === 1 ? -1 : 1;
      peep = 'squeak';
    }
    this.stands += ((this.left > 0 ? 1 : 0) - this.stands) * (1 - Math.exp(-(this.left > 0 ? 22 : 5) * seconds));
    if (this.left <= 0) return peep;
    const way = RUNNER.speed * seconds;
    if (!this.isFree(this.facing)) {
      this.left = 0;
      return peep;
    }
    this.x += this.facing * way;
    this.y = this.ground.groundY(this.x);
    this.left -= way;
    this.stride = (this.stride + seconds * 5.5) % 1;
    return peep;
  }

  /** @param way how far it is to you. Below zero is to the left. */
  private visit(way: number, seconds: number): void {
    const away = Math.abs(way);
    if (away < GUEST.from) this.stands += (1 - this.stands) * (1 - Math.exp(-6 * seconds));
    if (away > 4) this.facing = way < 0 ? -1 : 1;
    if (away < GUEST.until || away > GUEST.from || !this.isFree(this.facing)) return;
    this.x += this.facing * GUEST.speed * seconds;
    this.y = this.ground.groundY(this.x);
    this.stride = (this.stride + seconds * 2.2) % 1;
  }

  private isFree(side: -1 | 1): boolean {
    const next = this.x + side * 16;
    return this.ground.isOpen(next) && Math.abs(next - this.home) < RUNNER.leash;
  }
}
