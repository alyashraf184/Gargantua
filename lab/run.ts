import type { Beam, Block, Level } from './level';
import { nearbyOf } from './nearby';
import { closestOn, spotAt, type Point, type Rail } from './rails';
import { BODY, CLOSE, DASH, EDGE, FLIP, JELLY, JUMP, LOST_BELOW, LOST_SECONDS, MOTH, ORBIT, RAIL, RUN, STAR, THEORY, TICK } from './tuning';

/** In the dream there is everything that we made up. In the truth there is only what we know. */
export type World = 'dream' | 'truth';

export interface Keys {
  left: boolean;
  right: boolean;
  up: boolean;
  down: boolean;
  /** True as long as the key is held. */
  jump: boolean;
  /** These three are only true in the tick when the key goes down. */
  jumps: boolean;
  flips: boolean;
  dashes: boolean;
}

export type Happening =
  | { kind: 'jump' | 'dash' | 'bounce' | 'let-go' | 'crumble' | 'checkpoint' | 'goal' | 'again' | 'close' | 'pull-up'; x: number; y: number }
  | { kind: 'land'; speed: number; x: number; y: number }
  /** @property pulled how far away you were, so the picture can make it smooth */
  | { kind: 'grab'; pulled: Point; x: number; y: number }
  | { kind: 'flip'; world: World; x: number; y: number }
  /** @property streak how many in a row, for the sound */
  | { kind: 'star'; streak: number; x: number; y: number }
  | { kind: 'lost'; by: 'fall' | 'moth' | 'light'; x: number; y: number };

export interface Ride {
  rail: Rail;
  distance: number;
  speed: number;
}

const NO_KEYS: Keys = { left: false, right: false, up: false, down: false, jump: false, jumps: false, flips: false, dashes: false };

const toward = (now: number, wanted: number, step: number): number =>
  now < wanted ? Math.min(wanted, now + step) : Math.max(wanted, now - step);

/** One try of the level. Only rules: no pictures and no sound, so a robot can play it a thousand times as fast. */
export class FlipRun {
  x: number;
  y: number;
  vx = 0;
  vy = 0;
  facing: -1 | 1 = 1;
  world: World;
  standingOn: Block | undefined;
  ride: Ride | undefined;
  /** Seconds left of a dash. */
  dashFor = 0;
  canDash = true;
  /** Seconds until the next try, after something went wrong. */
  lostFor = 0;
  /** The clock runs from the first key press to the goal. */
  time = 0;
  hasBegun = false;
  isDone = false;
  flips = 0;
  falls = 0;
  /** Flips in the very last moment. */
  closeCalls = 0;
  /** The number of the last checkpoint. */
  checkpoint = 0;
  readonly stars: Set<number>;
  /** For every theory: seconds since somebody stepped on it. Whole ones are not in here. */
  readonly cracks: Map<Block, number>;
  private happenings: Happening[] = [];
  private coyote = 0;
  private early = 0;
  private earlyFlip = 0;
  private earlyDash = 0;
  /** The speed that comes back once you are over the edge. */
  private speedOverEdge = 0;
  private isJumping = false;
  private sinceFlip = 1;
  private sinceDash = 1;
  private railLock = 0;
  private lockedRail: Rail | undefined;
  private streak = 0;
  private sinceStar = 9;
  private dashWay = { x: 1, y: 0 };
  /** Walls that appeared around you. They let you out first. */
  private inside: Block[] = [];

  constructor(readonly level: Level) {
    const [start] = level.checkpoints;
    this.x = start.x;
    this.y = start.y;
    this.world = start.world;
    this.stars = new Set();
    this.cracks = new Map();
  }

  /** An exact copy, for a robot that wants to try something out. */
  copy(): FlipRun {
    const twin = Object.assign(Object.create(FlipRun.prototype) as FlipRun, this) as { -readonly [Key in keyof FlipRun]: FlipRun[Key] } & FlipRun;
    twin.stars = new Set(this.stars);
    twin.cracks = new Map(this.cracks);
    twin.happenings = [];
    twin.ride = this.ride && { ...this.ride };
    return twin;
  }

  takeHappenings(): Happening[] {
    return this.happenings.splice(0);
  }

  /** Is this block there right now, in this world? */
  isSolid(block: Block): boolean {
    if (block.kind === 'imagined') return this.world === 'dream';
    return block.kind === 'measured' || (this.cracks.get(block) ?? 0) < THEORY.holds;
  }

  tick(keys: Keys): void {
    if (this.isDone) return;
    this.hasBegun ||= keys.left || keys.right || keys.jumps || keys.flips || keys.dashes;
    if (this.hasBegun) this.time += TICK;
    this.age();
    if (this.lostFor > 0) {
      this.lostFor -= TICK;
      if (this.lostFor <= 0) this.wakeUp();
      return;
    }
    if (keys.jumps) this.early = JUMP.early;
    if (keys.flips) this.earlyFlip = FLIP.early;
    if (keys.dashes) this.earlyDash = DASH.early;
    if (this.earlyFlip > 0 && this.sinceFlip >= FLIP.pause) this.flip();
    if (this.earlyDash > 0 && this.canDash && this.sinceDash >= DASH.pause) this.beginDash(keys);
    if (this.dashFor > 0) this.dash();
    else if (this.ride) this.slide(this.ride);
    else this.move(keys);
    if (!this.ride && this.dashFor <= 0) this.grab();
    this.touch();
  }

  private tell(happening: Happening): void {
    this.happenings.push(happening);
  }

  private age(): void {
    this.coyote -= TICK;
    this.early -= TICK;
    this.earlyFlip -= TICK;
    this.earlyDash -= TICK;
    this.railLock -= TICK;
    this.sinceFlip += TICK;
    this.sinceDash += TICK;
    this.sinceStar += TICK;
    for (const [block, crack] of this.cracks) {
      const next = crack + TICK;
      if (crack < THEORY.holds && next >= THEORY.holds) this.tell({ kind: 'crumble', x: block.x + block.width / 2, y: block.y });
      if (next > THEORY.holds + THEORY.gone) this.cracks.delete(block);
      else this.cracks.set(block, next);
    }
  }

  private flip(): void {
    const isClose = this.isAboutToHit();
    this.world = this.world === 'dream' ? 'truth' : 'dream';
    this.sinceFlip = 0;
    this.earlyFlip = 0;
    this.flips++;
    // Without the truth there is no orbit. But you keep all of your speed.
    if (this.ride && this.world === 'dream') this.letGo(0);
    // Whoever stands on a dream may still jump off it for a moment.
    if (this.standingOn?.kind === 'imagined' && this.world === 'truth') {
      this.standingOn = undefined;
      this.coyote = JUMP.coyote;
    }
    if (this.world === 'dream') this.inside = this.level.blocks.filter((it) => it.kind === 'imagined' && !it.isThin && this.isIn(it));
    this.tell({ kind: 'flip', world: this.world, x: this.x, y: this.y });
    if (!isClose) return;
    this.closeCalls++;
    this.vx = toward(this.vx, Math.sign(this.vx) * CLOSE.fastest, CLOSE.push);
    this.tell({ kind: 'close', x: this.x, y: this.y });
  }

  /** Would you run into something in the next moment, if you did not flip now? */
  private isAboutToHit(): boolean {
    if (Math.abs(this.vx) < CLOSE.slowest) return false;
    const { blocks, moths, beams } = nearbyOf(this.level, this.x);
    const isAt = (x: number, y: number): boolean =>
      this.world === 'truth'
        ? beams.some((it) => isInBeam(it, x, y))
        : moths.some((it) => isAtMoth(it, x, y)) || blocks.some((it) => it.kind === 'imagined' && !it.isThin && isInBlock(it, x, y));
    if (isAt(this.x, this.y)) return false;
    return [0.25, 0.5, 0.75, 1].some((share) => isAt(this.x + this.vx * CLOSE.seconds * share, this.y + this.vy * CLOSE.seconds * share));
  }

  private beginDash({ left, right, up, down }: Keys): void {
    let x = Number(right) - Number(left);
    const y = Number(down) - Number(up);
    if (x === 0 && y === 0) x = this.facing;
    const size = Math.hypot(x, y);
    this.dashWay = { x: x / size, y: y / size };
    if (x !== 0) this.facing = x > 0 ? 1 : -1;
    this.dashFor = DASH.seconds;
    this.sinceDash = 0;
    this.earlyDash = 0;
    this.canDash = false;
    this.ride = undefined;
    this.isJumping = false;
    this.tell({ kind: 'dash', x: this.x, y: this.y });
  }

  private dash(): void {
    const speed = Math.max(DASH.speed, Math.abs(this.vx) * 0.98);
    this.vx = this.dashWay.x * speed;
    this.vy = this.dashWay.y * DASH.speed;
    this.moveAcross();
    this.moveDown();
    this.dashFor -= TICK;
    if (this.dashFor > 0) return;
    this.vx *= DASH.keeps;
    this.vy *= DASH.keeps * 0.7;
  }

  private move({ left, right, jump }: Keys): void {
    const way = Number(right) - Number(left);
    if (way !== 0) this.facing = way > 0 ? 1 : -1;
    const isOnGround = this.standingOn !== undefined;
    const isFasterThanLegs = way !== 0 && Math.abs(this.vx) > RUN.speed && Math.sign(this.vx) === way;
    const [speedUp, brake, easeOff] = isOnGround
      ? [RUN.speedUp, RUN.brake, RUN.easeOff.ground]
      : [RUN.airSpeedUp, RUN.airBrake, RUN.easeOff.air];
    const step = isFasterThanLegs ? easeOff : way === 0 ? brake : speedUp;
    this.vx = toward(this.vx, way * RUN.speed, step * TICK);

    if (this.early > 0 && (isOnGround || this.coyote > 0)) this.jump(-JUMP.speed);
    if (this.isJumping && !jump && this.vy < 0) {
      this.vy *= JUMP.cut;
      this.isJumping = false;
    }
    this.vy = Math.min(JUMP.fastestFall, this.vy + (this.vy < 0 ? JUMP.gravityUp : JUMP.gravityDown) * TICK);
    this.moveAcross();
    this.moveDown();
  }

  private jump(vy: number): void {
    this.vy = vy;
    this.isJumping = true;
    this.standingOn = undefined;
    this.coyote = 0;
    this.early = 0;
    this.tell({ kind: 'jump', x: this.x, y: this.y });
  }

  /* ---------- the ground ---------- */

  private isIn(block: Block): boolean {
    return isInBlock(block, this.x, this.y);
  }

  private moveAcross(): void {
    this.x += this.vx * TICK;
    if (this.inside.length > 0) this.inside = this.inside.filter((it) => this.isIn(it));
    for (const block of nearbyOf(this.level, this.x).blocks) {
      if (block.isThin || !this.isIn(block) || !this.isSolid(block) || this.inside.includes(block)) continue;
      // Almost made it? Then you made it.
      const below = this.y - block.y;
      if (below <= 20 && this.vy >= 0) {
        this.y = block.y;
        continue;
      }
      if (below <= EDGE.reach && !this.standingOn) this.pullUp(below);
      this.x = this.vx > 0 ? block.x - BODY.half : block.x + block.width + BODY.half;
      this.vx = 0;
      this.dashFor = Math.min(this.dashFor, TICK);
      return;
    }
    if (this.speedOverEdge === 0) return;
    this.vx = toward(this.vx, this.speedOverEdge, Math.abs(this.speedOverEdge));
    this.speedOverEdge = 0;
  }

  private pullUp(below: number): void {
    const up = -Math.sqrt(2 * JUMP.gravityUp * (below + EDGE.over));
    if (this.vy <= up) return;
    if (this.speedOverEdge === 0) {
      this.speedOverEdge = this.vx * EDGE.keeps;
      this.tell({ kind: 'pull-up', x: this.x, y: this.y });
    }
    this.vy = up;
    this.isJumping = false;
  }

  private moveDown(): void {
    const before = this.y;
    const wasOn = this.standingOn;
    this.y += this.vy * TICK;
    this.standingOn = undefined;
    for (const block of nearbyOf(this.level, this.x).blocks) {
      const isBeside = this.x + BODY.half > block.x && this.x - BODY.half < block.x + block.width;
      if (!isBeside || !this.isSolid(block) || this.inside.includes(block)) continue;
      if (this.vy >= 0 && before <= block.y + 1 && this.y >= block.y) this.land(block, wasOn);
      else if (!block.isThin && this.vy < 0 && this.isIn(block)) {
        this.y = block.y + block.height + BODY.height;
        this.vy = 0;
      }
    }
    if (wasOn && !this.standingOn && this.vy >= 0) {
      this.coyote = JUMP.coyote;
      this.vy = Math.min(this.vy, 60);
    }
  }

  private land(block: Block, wasOn: Block | undefined): void {
    if (!wasOn) this.tell({ kind: 'land', speed: this.vy, x: this.x, y: block.y });
    this.y = block.y;
    this.vy = 0;
    this.standingOn = block;
    this.isJumping = false;
    this.canDash = true;
    if (block.kind === 'theory' && !this.cracks.has(block)) this.cracks.set(block, 0);
  }

  /* ---------- the orbits ---------- */

  private grab(): void {
    if (this.world !== 'truth') return;
    for (const rail of nearbyOf(this.level, this.x).rails) {
      if (this.railLock > 0 && rail === this.lockedRail) continue;
      // From below, you can jump through a line. An orbit catches you from everywhere.
      if (!rail.isLoop && this.vy < -40) continue;
      const spot = closestOn(rail, this.x, this.y, this.sinceFlip < TICK / 2 ? RAIL.grabOnFlip : RAIL.grab);
      if (!spot || (this.standingOn && !rail.isLoop && this.y < spotAt(rail, spot.distance).y - 4)) continue;
      const { dx, dy, ...at } = spotAt(rail, spot.distance);
      const along = this.vx * dx + this.vy * dy;
      // Where the line ends, it lets you go.
      if (!rail.isLoop && (along > 0 ? spot.distance >= rail.length - 2 : spot.distance <= 2 && along < -30)) continue;
      const speed = Math.abs(along) > 30 ? along : this.facing * Math.sign(dx || 1) * 60;
      this.ride = { rail, distance: spot.distance, speed };
      this.standingOn = undefined;
      this.canDash = true;
      this.isJumping = false;
      this.tell({ kind: 'grab', pulled: { x: this.x - at.x, y: this.y - at.y }, x: at.x, y: at.y });
      Object.assign(this, at);
      return;
    }
  }

  private slide(ride: Ride): void {
    const { rail } = ride;
    const here = spotAt(rail, ride.distance);
    const way = ride.speed < 0 ? -1 : 1;
    let speed = Math.abs(ride.speed);
    if (rail.orbit) {
      const { star, half } = rail.orbit;
      const toStar = Math.hypot(here.x - star.x, here.y - star.y);
      // This is how fast a real planet is at this place of its orbit.
      const wanted = ORBIT.speed * Math.sqrt(Math.max(ORBIT.slowest, (2 * half) / toStar - 1));
      speed = toward(speed, wanted, ORBIT.response * TICK);
    } else {
      speed += RAIL.pull * here.dy * way * TICK;
      if (speed < RAIL.slowest) speed = Math.min(RAIL.slowest, speed + RAIL.boost * TICK);
      speed = Math.min(RAIL.fastest, speed);
    }
    ride.speed = speed * way;
    ride.distance += ride.speed * TICK;
    const { x, y, dx, dy } = spotAt(rail, ride.distance);
    this.x = x;
    this.y = y;
    this.vx = dx * ride.speed;
    this.vy = dy * ride.speed;
    if (Math.abs(this.vx) > 20) this.facing = this.vx > 0 ? 1 : -1;
    if (this.early > 0) {
      this.letGo(RAIL.jump);
      this.early = 0;
      this.isJumping = false;
      this.tell({ kind: 'jump', x, y });
    } else if (!rail.isLoop && (ride.distance <= 0 || ride.distance >= rail.length)) this.letGo(0);
  }

  private letGo(up: number): void {
    const { ride } = this;
    if (!ride) return;
    this.vy = Math.max(-1250, this.vy - up);
    this.ride = undefined;
    this.lockedRail = ride.rail;
    this.railLock = up > 0 ? RAIL.lock : 0;
    this.isJumping = false;
    this.tell({ kind: 'let-go', x: this.x, y: this.y });
  }

  /* ---------- everything you can touch ---------- */

  private touch(): void {
    const { level, x, y } = this;
    const nearby = nearbyOf(level, x);
    const middle = y - BODY.height / 2;
    if (this.world === 'dream') {
      for (const jelly of nearby.jellies) {
        const isAbove = this.vy > 0 && Math.abs(x - jelly.x) < JELLY.radius + BODY.half && y > jelly.y - 26 && y < jelly.y + 20;
        if (!isAbove) continue;
        this.vy = -JELLY.throws;
        this.y = jelly.y - 26;
        this.canDash = true;
        this.isJumping = false;
        this.dashFor = 0;
        this.tell({ kind: 'bounce', x: jelly.x, y: jelly.y });
      }
      for (const moth of nearby.moths) {
        if (isAtMoth(moth, x, y)) return this.lose('moth');
      }
    } else {
      for (const beam of nearby.beams) {
        if (isInBeam(beam, x, y)) return this.lose('light');
      }
    }
    for (const { star, index } of nearby.stars) {
      if (this.stars.has(index) || Math.hypot(star.x - x, star.y - middle) > STAR.reach) continue;
      this.stars.add(index);
      this.streak = this.sinceStar < 0.9 ? this.streak + 1 : 0;
      this.sinceStar = 0;
      this.tell({ kind: 'star', streak: this.streak, x: star.x, y: star.y });
    }
    const next = level.checkpoints[this.checkpoint + 1];
    if (next && x >= next.x && y <= next.y + 60 && (this.standingOn || this.ride)) {
      this.checkpoint++;
      this.tell({ kind: 'checkpoint', x: next.x, y: next.y });
    }
    if (Math.hypot(level.goal.x - x, level.goal.y - middle) < 60) {
      this.isDone = true;
      this.tell({ kind: 'goal', x, y });
    } else if (y > nearby.lowest + LOST_BELOW) this.lose('fall');
  }

  private lose(by: 'fall' | 'moth' | 'light'): void {
    this.falls++;
    this.lostFor = LOST_SECONDS;
    this.ride = undefined;
    this.dashFor = 0;
    this.tell({ kind: 'lost', by, x: this.x, y: this.y });
  }

  private wakeUp(): void {
    const { x, y, world } = this.level.checkpoints[this.checkpoint];
    Object.assign(this, { x, y, world, vx: 0, vy: 0, facing: 1, lostFor: 0, canDash: true, standingOn: undefined, ride: undefined });
    this.cracks.clear();
    this.inside = [];
    Object.assign(this, { coyote: 0, early: 0, earlyFlip: 0, earlyDash: 0, speedOverEdge: 0, isJumping: false });
    this.tell({ kind: 'again', x, y });
  }
}

const isInBlock = (block: Block, x: number, y: number): boolean =>
  x + BODY.half > block.x && x - BODY.half < block.x + block.width && y > block.y && y - BODY.height < block.y + block.height;

/** Things that hurt are a little smaller than they look. */
const isInBeam = (beam: Beam, x: number, y: number): boolean =>
  x + BODY.half - 3 > beam.x && x - BODY.half + 3 < beam.x + beam.width && y > beam.top && y - BODY.height < beam.bottom;

function isAtMoth(moth: Point, x: number, y: number): boolean {
  const nearX = Math.max(x - BODY.half, Math.min(x + BODY.half, moth.x));
  const nearY = Math.max(y - BODY.height, Math.min(y, moth.y));
  return Math.hypot(nearX - moth.x, nearY - moth.y) < MOTH.radius - 3;
}

export { NO_KEYS };
