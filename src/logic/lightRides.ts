import { GLIDE, MOVE } from '../config/tuning';
import type { LightPath } from '../data/types';
import { closestOn, curveOf, spotOn, type Curve } from './lightCurves';
import { isOverLedge, ledgeY, type Terrain } from './terrain';
import { stepWalker, throwUp, type Walker, type WalkerBody, type WalkerEvents, type WalkerInput } from './walker';

interface Ride {
  curve: Curve;
  /** How far along the curve. */
  distance: number;
  /** In pixels per second. Below zero goes back toward the beginning. */
  speed: number;
  way: -1 | 1;
  /** How long somebody has been leaning out over the end. */
  leansFor: number;
}

/**
 * Golden paths that only exist in Reality View. They carry you slowly, like a cable
 * car, and at the end they wait. Whoever jumps gets off, and whoever leaves Reality
 * View falls back into the dream.
 */
export class LightRides {
  readonly curves: readonly Curve[];
  private ride: Ride | undefined;
  /** The curve that somebody has just left, and how long it lets them go. */
  private left: { curve: Curve; for: number } | undefined;
  private sinceFlip = Infinity;
  private wasHonest = false;

  constructor(paths: readonly LightPath[]) {
    this.curves = paths.map(curveOf);
  }

  get isRiding(): boolean {
    return this.ride !== undefined;
  }

  /** Where the ride is right now, for pictures and for robots. */
  get place(): { curve: Curve; distance: number; speed: number } | undefined {
    return this.ride;
  }

  letGo(): void {
    this.ride = undefined;
  }

  /** Moves the body by one small tick: along a path of light, or on its own feet like always. */
  step(
    walker: Walker,
    input: WalkerInput,
    body: WalkerBody,
    terrain: Terrain,
    seconds: number,
    isHonest: boolean,
  ): WalkerEvents {
    if (this.curves.length === 0) return stepWalker(walker, input, body, terrain, seconds);
    if (isHonest !== this.wasHonest) this.sinceFlip = 0;
    this.wasHonest = isHonest;
    if (!isHonest) this.letGo();
    if (this.left && (this.left.for -= seconds) <= 0) this.left = undefined;
    const events = this.ride ? this.carry(this.ride, walker, input, body, terrain, seconds) : stepWalker(walker, input, body, terrain, seconds);
    if (isHonest && !this.ride) this.look(walker, input);
    this.sinceFlip += seconds;
    return events;
  }

  /** Could somebody at this spot get onto a path by looking closely? */
  shimmersAt(x: number, y: number): boolean {
    return this.curves.some((curve) => {
      const spot = closestOn(curve, x, y, GLIDE.catchOnFlip * 0.8);
      return spot !== undefined && (curve.isLoop || isNearEnd(curve, spot.distance));
    });
  }

  private look(walker: Walker, input: WalkerInput): void {
    const { x, y, vy, standingOn } = walker;
    const hasJustFlipped = this.sinceFlip < GLIDE.flipSeconds;
    // Whoever jumps up through a path wants to get to the other side.
    if (standingOn === null && vy < 0 && !hasJustFlipped) return;
    for (const curve of this.curves) {
      if (this.left?.curve === curve) continue;
      const spot = closestOn(curve, x, y, hasJustFlipped ? GLIDE.catchOnFlip : GLIDE.catch);
      if (!spot) continue;
      const { dx } = spotOn(curve, spot.distance);
      const inward = spot.distance < curve.length / 2 ? 1 : -1;
      if (standingOn !== null) {
        // On solid ground, only a step onto the end of a path counts.
        const isSteppingOn = !curve.isLoop && isNearEnd(curve, spot.distance) && Math.sign(dx * inward) === input.direction;
        if (!isSteppingOn) continue;
      }
      const wanted = input.direction === 0 ? inward : Math.sign(dx) === input.direction ? 1 : -1;
      const way = curve.isLoop ? 1 : isNearEnd(curve, spot.distance) ? inward : wanted;
      this.ride = { curve, distance: spot.distance, speed: 0, way, leansFor: 0 };
      walker.standingOn = null;
      return;
    }
  }

  private carry(ride: Ride, walker: Walker, input: WalkerInput, body: WalkerBody, terrain: Terrain, seconds: number): WalkerEvents {
    const { curve } = ride;
    const { isLoop, length } = curve;
    if (input.jump) {
      this.leave(ride);
      throwUp(walker, MOVE.takeoffSpeed);
      // This is a normal jump, so letting go of the key early makes it smaller.
      walker.jumpedFrom = walker.y;
      return { jumped: true, landingSpeed: 0 };
    }
    const before = spotOn(curve, ride.distance);
    if (!isLoop && input.direction !== 0 && Math.abs(before.dx) > 0.2) ride.way = Math.sign(before.dx) === input.direction ? 1 : -1;
    const isAtEnd = !isLoop && (ride.way === 1 ? ride.distance >= length : ride.distance <= 0);
    // A bit slower uphill, and a bit faster downhill.
    const wanted = isAtEnd ? 0 : ride.way * GLIDE.speed * (1 + GLIDE.slope * before.dy * ride.way);
    const change = GLIDE.power * seconds;
    ride.speed = ride.speed < wanted ? Math.min(wanted, ride.speed + change) : Math.max(wanted, ride.speed - change);
    ride.distance += ride.speed * seconds;
    if (!isLoop) ride.distance = Math.min(length, Math.max(0, ride.distance));
    if (isAtEnd) ride.speed = 0;

    const { x, y, dx, dy } = spotOn(curve, ride.distance);
    Object.assign(walker, { x, y, vx: dx * ride.speed, vy: dy * ride.speed, standingOn: null, coyote: 0 });
    if (input.direction !== 0) walker.facing = input.direction;
    else if (Math.abs(walker.vx) > 12) walker.facing = walker.vx > 0 ? 1 : -1;
    if (isAtEnd) this.stopAt(ride, walker, input, body, terrain, seconds);
    return { jumped: false, landingSpeed: 0 };
  }

  /** The end of a path. If there is ground, the feet step onto it. If not, there is time to look around. */
  private stopAt(ride: Ride, walker: Walker, { direction }: WalkerInput, body: WalkerBody, terrain: Terrain, seconds: number): void {
    const ground = supportBelow(terrain, walker.x, walker.y);
    if (ground !== undefined) {
      this.leave(ride);
      Object.assign(walker, { y: ground.y, vx: 0, vy: 0, standingOn: ground.standingOn, coyote: MOVE.coyoteSeconds });
      return;
    }
    const outward = Math.sign(spotOn(ride.curve, ride.distance).dx) * ride.way;
    ride.leansFor = direction === outward ? ride.leansFor + seconds : 0;
    if (ride.leansFor < GLIDE.leanSeconds) return;
    this.leave(ride);
    walker.vx = outward * body.walkSpeed;
  }

  private leave({ curve }: Ride): void {
    this.ride = undefined;
    this.left = { curve, for: GLIDE.letsGoFor };
  }
}

const isNearEnd = ({ length }: Curve, distance: number): boolean =>
  distance < GLIDE.endReach || distance > length - GLIDE.endReach;

/** Is there something to stand on, right below the end of a path? */
function supportBelow(terrain: Terrain, x: number, y: number): { y: number; standingOn: Walker['standingOn'] } | undefined {
  const isClose = (top: number): boolean => top >= y - 3 && top <= y + GLIDE.endStep;
  const ground = terrain.groundY(x);
  if (isClose(ground)) return { y: ground, standingOn: 'ground' };
  const number = terrain.ledges.findIndex(
    (it, index) => !terrain.goneLedges.has(index) && isOverLedge(it, x) && isClose(ledgeY(it, x)),
  );
  return number === -1 ? undefined : { y: ledgeY(terrain.ledges[number], x), standingOn: number };
}
