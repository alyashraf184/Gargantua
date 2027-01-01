import { BODY, MOTH, RIDE } from '../../config/adventureTuning';
import type { Terrain } from '../terrain';
import type { Creature, CreatureNews, Prey } from './creature';

export type MothMood =
  /** Drifting in circles around its favorite spot. */
  | 'circling'
  /** It has seen your helmet light. It holds still and glows brighter and brighter. */
  | 'aiming'
  | 'diving'
  | 'returning'
  /** On its back in the dust. */
  | 'stunned'
  /** Somebody sits on its back. */
  | 'carrying';

/** Moths do not swim. */
const floorOrWater = (terrain: Terrain, x: number): number => Math.min(terrain.floorY(x), terrain.sea ?? Infinity);

interface Dive {
  from: { x: number; y: number };
  /** The lowest point of the swoop. */
  low: { x: number; y: number };
  seconds: number;
}

/** An imagined creature that loves the light of your helmet and swoops down to it. */
export class Moth implements Creature {
  readonly kind = 'moth';
  readonly size = MOTH.size;
  x: number;
  y: number;
  facing: -1 | 1 = -1;
  mood: MothMood = 'circling';
  since = 0;
  private vy = 0;
  /** Where it comes to rest after a pulse. */
  private bed = 0;
  private stunSeconds = 0;
  private calmFor = 0;
  /** How long it will rest once it is home. */
  private tiredFor = 0;
  private dive: Dive | undefined;
  /** Where it is on its circle. */
  private angle: number;

  constructor(private readonly home: { x: number; y: number }) {
    // So that two moths next to each other do not move in step.
    this.angle = home.x;
    this.x = home.x;
    this.y = home.y;
  }

  get isDangerous(): boolean {
    return this.mood === 'diving';
  }

  get stunnedFor(): number {
    return this.mood === 'stunned' ? this.stunSeconds - this.since : 0;
  }

  step(seconds: number, prey: Prey, terrain: Terrain): CreatureNews | undefined {
    this.since += seconds;
    this.calmFor = Math.max(0, this.calmFor - seconds);
    switch (this.mood) {
      case 'circling':
        this.angle += seconds * 1.3;
        this.glideTo(this.circle, seconds, MOTH.returnSpeed);
        if (this.calmFor > 0 || !this.sees(prey)) return undefined;
        this.enter('aiming');
        return 'warns';
      case 'aiming':
        this.look(prey.x);
        // It rises a little, like somebody taking a deep breath.
        this.y -= 22 * seconds;
        if (!prey.isFair) {
          this.enter('returning');
          return undefined;
        }
        if (this.since < MOTH.aimSeconds) return undefined;
        this.startDive(prey, terrain);
        return 'strikes';
      case 'diving':
        return this.swoop(terrain);
      case 'returning':
        if (this.glideTo(this.circle, seconds, MOTH.returnSpeed) > 4) return undefined;
        this.enter('circling');
        this.calmFor = Math.max(MOTH.calmSeconds, this.tiredFor);
        this.tiredFor = 0;
        return undefined;
      case 'stunned':
        return this.lieDown(seconds);
      case 'carrying':
        // Whoever sits on it says where to go.
        return undefined;
    }
  }

  stun(terrain: Terrain, seconds: number): boolean {
    if (this.mood === 'stunned' || this.mood === 'carrying') return false;
    this.vy = -90;
    this.bed = terrain.sky ? this.y + MOTH.sinks : floorOrWater(terrain, this.x) - this.size * 0.7;
    this.stunSeconds = seconds;
    this.enter('stunned');
    return true;
  }

  /** It flies with somebody on its back. */
  carryTo(x: number, y: number, facing: -1 | 1): void {
    if (this.mood !== 'carrying') this.enter('carrying');
    this.x = x;
    this.y = y;
    this.facing = facing;
  }

  /** Nobody sits on it any more. It flies home and has a rest. */
  letGo(): void {
    this.enter('returning');
    this.tiredFor = RIDE.calmSeconds;
  }

  reset(): void {
    this.x = this.home.x;
    this.y = this.home.y;
    this.calmFor = MOTH.calmSeconds;
    this.tiredFor = 0;
    this.enter('circling');
  }

  private get circle(): { x: number; y: number } {
    return {
      x: this.home.x + Math.cos(this.angle) * 46,
      y: this.home.y + Math.sin(this.angle * 2) * 16,
    };
  }

  private sees({ x, y, isFair }: Prey): boolean {
    const below = y - this.y;
    const { across, down } = MOTH.notices;
    return isFair && Math.abs(x - this.x) < across && below > 0 && below < down;
  }

  private startDive({ x, y }: Prey, terrain: Terrain): void {
    const lowest = floorOrWater(terrain, x) - this.size;
    const low = { x, y: Math.min(lowest, y - BODY.height / 2) };
    const length = 2 * Math.hypot(low.x - this.x, low.y - this.y);
    const seconds = Math.max(MOTH.shortestDive, length / MOTH.diveSpeed);
    this.dive = { from: { x: this.x, y: this.y }, low, seconds };
    this.enter('diving');
  }

  /** One smooth curve: down to where the light was, and up again on the other side. */
  private swoop(terrain: Terrain): undefined {
    const { dive } = this;
    if (!dive) return undefined;
    const t = Math.min(1, this.since / dive.seconds);
    const { from, low } = dive;
    const nextX = from.x + (low.x - from.x) * 2 * t;
    if (Math.abs(nextX - this.x) > 0.1) this.facing = nextX < this.x ? -1 : 1;
    this.x = nextX;
    const curve = low.y - (low.y - from.y) * (1 - 2 * t) ** 2;
    this.y = Math.min(curve, floorOrWater(terrain, this.x) - this.size);
    if (t === 1) this.enter('returning');
    return undefined;
  }

  private lieDown(seconds: number): CreatureNews | undefined {
    const { bed } = this;
    const wasInTheAir = this.y < bed;
    this.vy += MOTH.fallGravity * seconds;
    this.y = Math.min(bed, this.y + this.vy * seconds);
    if (this.since >= this.stunSeconds) this.enter('returning');
    return wasInTheAir && this.y === bed ? 'lands' : undefined;
  }

  /** @returns how far away it still is. */
  private glideTo(spot: { x: number; y: number }, seconds: number, speed: number): number {
    const dx = spot.x - this.x;
    const dy = spot.y - this.y;
    const distance = Math.hypot(dx, dy);
    if (distance < 0.01) return 0;
    const share = Math.min(1, (speed * seconds) / distance);
    if (Math.abs(dx) > 1) this.facing = dx < 0 ? -1 : 1;
    this.x += dx * share;
    this.y += dy * share;
    return distance * (1 - share);
  }

  private look(x: number): void {
    if (Math.abs(x - this.x) > 4) this.facing = x < this.x ? -1 : 1;
  }

  private enter(mood: MothMood): void {
    this.mood = mood;
    this.since = 0;
  }
}
