import type { Keys } from '../input/keys';
import { Autopilot } from '../logic/autopilot';
import type { Lander, LanderControls } from '../logic/lander';

const HANDS_OFF: LanderControls = { turn: 0, thrust: false };

/** Who flies the ship: you or the autopilot. Both have the same two controls. */
export class Cockpit {
  /** What the pilot is doing right now. */
  controls = HANDS_OFF;
  private autopilot: Autopilot | null = null;

  constructor(
    private readonly keys: Pick<Keys, 'isDown'>,
    private readonly relativeGravity: number,
  ) {}

  get isAutopilot(): boolean {
    return this.autopilot !== null;
  }

  /** Somebody new takes the seat. */
  changePilot(toAutopilot: boolean): void {
    this.autopilot = toAutopilot ? new Autopilot() : null;
    this.controls = HANDS_OFF;
  }

  /** Asked before every small step of the flight. */
  steer(lander: Lander): LanderControls {
    this.controls = this.autopilot?.steer(lander, this.relativeGravity) ?? this.readKeys();
    return this.controls;
  }

  private readKeys(): LanderControls {
    const left = this.keys.isDown('left');
    const right = this.keys.isDown('right');
    // Both at once cancel each other out.
    return { turn: left === right ? 0 : left ? -1 : 1, thrust: this.keys.isDown('thrust') };
  }
}
