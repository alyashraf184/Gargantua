import type Phaser from 'phaser';
import { DEPTH, type PictureKit } from '../art/kit';
import { Random } from '../art/random';
import { VIEW } from '../config/tuning';
import { clamp01 } from '../logic/ease';

/** Fine dust far behind the rocks, and a few big grains right in front of the window. */
const FAR = { count: 110, depth: [0.16, 0.85], light: 0.75 } as const;
const NEAR = { count: 16, depth: [1.7, 2.9], light: 0.26 } as const;
/** How long the camera looks for one picture. That is what makes a line out of a grain. In seconds. */
const SHUTTER = 0.13;
const ROOM = 320;
const COLORS = [0xffe2c4, 0xcfdcff, 0xffffff];

interface Grain {
  x: number;
  y: number;
  depth: number;
  light: number;
  color: number;
  isNear: boolean;
}

/**
 * Dust that flies past. The faster the ship is, the longer are the lines that it draws. When the
 * ship stops, they simply get short and fade. The stars behind them never move out of shape.
 */
export class SpeedLines {
  private readonly far: Phaser.GameObjects.Graphics;
  private readonly near: Phaser.GameObjects.Graphics;
  private readonly grains: readonly Grain[];
  private come = 0;

  constructor(private readonly kit: PictureKit) {
    const { scene, stage } = kit;
    const add = (depth: number): Phaser.GameObjects.Graphics =>
      stage.addPainted(scene.add.graphics().setScrollFactor(0).setBlendMode('ADD'), depth);
    this.far = add(DEPTH.sky + 2);
    this.near = add(DEPTH.air + 4);
    const random = new Random('speed lines');
    const make = ({ count, depth, light }: typeof FAR | typeof NEAR, isNear: boolean): Grain[] =>
      Array.from({ length: count }, () => ({
        x: random.between(0, VIEW.width + ROOM),
        y: random.between(0, VIEW.height),
        depth: random.between(depth[0], depth[1]),
        light: light * random.between(0.35, 1),
        color: random.pick(COLORS),
        isNear,
      }));
    this.grains = [...make(FAR, false), ...make(NEAR, true)];
  }

  /**
   * @param speed in pixels per second
   * @param pace the same, compared with the usual speed of the ship
   */
  update(seconds: number, speed: number, pace: number): void {
    this.come += speed * seconds;
    this.far.clear();
    this.near.clear();
    if (this.kit.isStill()) return;
    const isFast = clamp01((pace - 1.05) / 0.7);
    const isMoving = clamp01(pace / 0.5);
    const lap = VIEW.width + ROOM;
    for (const { x, y, depth, light, color, isNear } of this.grains) {
      // Nothing flies right in front of the window until somebody is really fast.
      const seen = light * (isNear ? isFast : isMoving * (0.45 + 0.55 * isFast));
      if (seen < 0.01) continue;
      const long = Math.max(1.5, speed * depth * SHUTTER * (0.55 + 0.9 * isFast));
      const at = (((x - this.come * depth) % lap) + lap) % lap - ROOM / 2;
      const pen = isNear ? this.near : this.far;
      pen.lineStyle(isNear ? 2.2 : 0.7 + depth * 1.1, color, seen);
      pen.lineBetween(at, y, at + long, y);
    }
  }
}
