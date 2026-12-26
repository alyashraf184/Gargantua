import { BODY, EEL } from '../../config/adventureTuning';
import type { Terrain } from '../terrain';
import type { Creature, CreatureNews, Prey } from './creature';

export type EelMood =
  /** Only two small lights in a dark hole. */
  | 'hidden'
  /** The lights get bright. It is about to shoot out. */
  | 'warning'
  | 'lunging'
  /** Slowly back into its hole. It is harmless now. */
  | 'returning'
  | 'stunned';

/** An imagined eel that lives in a hole, and shoots out when somebody swims past. */
export class Eel implements Creature {
  readonly kind = 'eel';
  readonly size = EEL.size;
  mood: EelMood = 'hidden';
  since = 0;
  /** How far its head is out of the hole. */
  out = 0;
  /** Where it aims, as an angle. 0 is straight ahead. */
  private aim = 0;
  private calmFor = 0;
  private stunSeconds = 0;

  /** @param hole where it lives, and which way the hole opens */
  constructor(readonly hole: { x: number; y: number; facing: -1 | 1 }) {}

  get facing(): -1 | 1 {
    return this.hole.facing;
  }

  get x(): number {
    return this.hole.x + this.facing * Math.cos(this.aim) * this.out;
  }

  get y(): number {
    return this.hole.y + Math.sin(this.aim) * this.out;
  }

  get isDangerous(): boolean {
    return this.mood === 'lunging';
  }

  get stunnedFor(): number {
    return this.mood === 'stunned' ? this.stunSeconds - this.since : 0;
  }

  step(seconds: number, prey: Prey, _terrain: Terrain): CreatureNews | undefined {
    this.since += seconds;
    this.calmFor = Math.max(0, this.calmFor - seconds);
    switch (this.mood) {
      case 'hidden':
        if (this.calmFor > 0 || !this.sees(prey)) return undefined;
        this.enter('warning');
        return 'warns';
      case 'warning':
        if (!prey.isFair) {
          this.goHome();
          return undefined;
        }
        if (this.since < EEL.warningSeconds) return undefined;
        this.aim = this.angleTo(prey);
        this.enter('lunging');
        return 'strikes';
      case 'lunging':
        this.out += EEL.lungeSpeed * seconds;
        if (this.out < EEL.reach) return undefined;
        this.enter('returning');
        return undefined;
      case 'returning':
        this.out -= EEL.returnSpeed * seconds;
        if (this.out > 0) return undefined;
        this.goHome();
        return 'hides';
      case 'stunned':
        if (this.since >= this.stunSeconds) this.enter('returning');
        return undefined;
    }
  }

  /** In its hole it feels nothing. */
  stun(_terrain: Terrain, seconds: number): boolean {
    if (this.mood === 'stunned' || this.mood === 'hidden') return false;
    this.stunSeconds = seconds;
    this.enter('stunned');
    return true;
  }

  reset(): void {
    this.goHome();
  }

  private goHome(): void {
    this.out = 0;
    this.aim = 0;
    this.calmFor = EEL.calmSeconds;
    this.enter('hidden');
  }

  private sees({ x, y, isFair }: Prey): boolean {
    const ahead = (x - this.hole.x) * this.facing;
    const upAndDown = Math.abs(y - BODY.height / 2 - this.hole.y);
    return isFair && ahead > 0 && ahead < EEL.notices.across && upAndDown < EEL.notices.upAndDown;
  }

  /** It cannot turn far, because most of it stays in the hole. */
  private angleTo({ x, y }: Prey): number {
    const ahead = Math.max(1, (x - this.hole.x) * this.facing);
    const angle = Math.atan2(y - BODY.height / 2 - this.hole.y, ahead);
    return Math.min(EEL.widestAim, Math.max(-EEL.widestAim, angle));
  }

  private enter(mood: EelMood): void {
    this.mood = mood;
    this.since = 0;
  }
}
