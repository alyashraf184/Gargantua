import Phaser from 'phaser';
import { VIEW } from '../../config/tuning';
import { Random } from '../../art/random';
import { clamp01 } from '../../logic/ease';
import { seenFrom, stepsBack, WORLDS, type Look, type Place } from '../../logic/voyage';

const COUNT = 110;
/** From the middle of the movement to far outside of the picture. In pixels. */
const RANGE = { from: 46, to: 1500 };
/** How far a grain moves with every step of the camera, and how long its line gets. */
const MOVES = { per: 1.15, line: 0.05 };
/** They can only be seen while the camera is really fast. In steps per second. */
const SEEN = { from: 0.5, to: 4 };

/** Fine dust that flies past the camera. Without it, nobody would feel how fast it is. */
export class SpeedDust {
  private readonly lines: Phaser.GameObjects.Graphics;
  private readonly grains: readonly { turn: number; far: number; light: number }[];
  private before: number | undefined;
  private pace = 0;

  constructor(scene: Phaser.Scene) {
    this.lines = scene.add.graphics().setBlendMode(Phaser.BlendModes.ADD);
    const dice = new Random(23);
    this.grains = Array.from({ length: COUNT }, () => ({ turn: dice.next() * Math.PI * 2, far: dice.next(), light: 0.3 + 0.7 * dice.next() }));
  }

  update(seconds: number, camera: Place, look: Look): void {
    const { lines } = this;
    const steps = stepsBack(camera);
    const wanted = this.before === undefined || seconds <= 0 ? 0 : (steps - this.before) / seconds;
    this.before = steps;
    this.pace += (wanted - this.pace) * Math.min(1, seconds * 9);
    lines.clear();
    const light = clamp01((Math.abs(this.pace) - SEEN.from) / (SEEN.to - SEEN.from));
    if (light === 0) return;
    // Everything comes from the place that the camera leaves, or flies to.
    const { x, y } = seenFrom(camera, look, WORLDS[0]) ?? { x: VIEW.width / 2, y: VIEW.height / 2 };
    const depth = Math.log(RANGE.to / RANGE.from);
    for (const { turn, far, light: own } of this.grains) {
      const at = (((far - (steps * MOVES.per) / depth) % 1) + 1) % 1;
      const radius = RANGE.from * Math.exp(at * depth);
      const long = radius * Math.min(0.5, Math.abs(this.pace) * MOVES.line);
      const [cos, sin] = [Math.cos(turn), Math.sin(turn)];
      // New grains fade in, and old ones fade out, so none of them pops.
      const seen = light * own * Math.min(1, at * 5, (1 - at) * 5) * 0.34;
      lines.lineStyle(0.7 + at * 1.5, 0xcdd6ff, seen);
      lines.lineBetween(x + cos * radius, y + sin * radius, x + cos * (radius + long), y + sin * (radius + long));
    }
  }
}
