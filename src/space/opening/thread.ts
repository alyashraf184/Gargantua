import Phaser from 'phaser';
import { clamp01, ramp } from '../../logic/ease';
import { ribbonThrough, type Cross, type Knot } from '../../logic/ribbon';
import { LIGHTS_AT } from '../../logic/opening';
import { hiddenFrom, pathPlace, seenFrom, threadAt, type Look, type Place } from '../../logic/voyage';

const GOLD = 0xffd08a;
/** Half as wide as the ribbon, and how bright its middle is. To both sides, it fades to nothing. */
const LAYERS = [[13, 0.085], [4.6, 0.16], [1.55, 0.95]] as const;
/** So many points lie between two lights. */
const PER_LIGHT = 40;
const PLACES = Array.from({ length: (LIGHTS_AT.length - 1) * PER_LIGHT + 1 }, (_, i) => pathPlace(i / PER_LIGHT));
/** The newest piece is still faint, so that no end of a line jumps through the picture. In lights. */
const SOFT_END = 0.3;
/**
 * Right in front of the camera, the path does not look like a spiral yet, and it would rush through the
 * picture. So every piece fades in only after the camera has left it behind: between these two distances,
 * compared with how far away it will be in the end.
 */
const CLOSE = { from: 0.24, to: 0.6 };

/** The thread of light from planet to planet. It hangs in space, so it turns and grows with everything else. */
export class Thread {
  private readonly lines: Phaser.GameObjects.Graphics;

  constructor(scene: Phaser.Scene) {
    this.lines = scene.add.graphics().setBlendMode(Phaser.BlendModes.ADD);
  }

  update(age: number, camera: Place, look: Look): void {
    const { lines } = this;
    lines.clear();
    const end = threadAt(age);
    if (end <= 0) return;
    const hidden = hiddenFrom(camera, look);
    let row: Knot[] = [];
    const finish = (): void => {
      if (row.length > 1) this.draw(ribbonThrough(row));
      row = [];
    };
    for (const [i, place] of PLACES.entries()) {
      const at = i / PER_LIGHT;
      const seen = at > end ? undefined : seenFrom(camera, look, place);
      if (!seen) {
        finish();
        continue;
      }
      const isNear = ramp((place.z - camera.z) / place.z, CLOSE.from, CLOSE.to);
      const isNew = at > end - SOFT_END && end < LIGHTS_AT.length - 1;
      const light = (isNew ? clamp01((end - at) / SOFT_END) : 1) * isNear * (1 - hidden(seen, place.z));
      row.push({ x: seen.x, y: seen.y, light });
    }
    finish();
  }

  private draw(row: readonly Cross[]): void {
    for (const [half, bright] of LAYERS) {
      for (let i = 1; i < row.length; i++) {
        const [a, b] = [row[i - 1], row[i]];
        if (a.light + b.light < 0.004) continue;
        this.side(a, b, half, bright);
        this.side(a, b, -half, bright);
      }
    }
  }

  /** From the bright middle to an edge that is not there any more. */
  private side(a: Cross, b: Cross, wide: number, bright: number): void {
    const { lines } = this;
    const [outAx, outAy] = [a.x + a.acrossX * wide, a.y + a.acrossY * wide];
    const [outBx, outBy] = [b.x + b.acrossX * wide, b.y + b.acrossY * wide];
    const [lightA, lightB] = [a.light * bright, b.light * bright];
    lines.fillGradientStyle(GOLD, GOLD, GOLD, GOLD, lightA, lightB, 0, 0).fillTriangle(a.x, a.y, b.x, b.y, outAx, outAy);
    lines.fillGradientStyle(GOLD, GOLD, GOLD, GOLD, lightB, 0, 0, 0).fillTriangle(b.x, b.y, outBx, outBy, outAx, outAy);
  }
}
