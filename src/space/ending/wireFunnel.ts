import type Phaser from 'phaser';
import { ENDING, VIEW } from '../../config/tuning';
import { clamp01 } from '../../logic/ease';
import type { Point } from '../../logic/lens';

/** The lavender of the IMAGINED tag. */
const COLOR = 0xcdbdff;
const SPOKES = 32;
const CORNERS = 96;
/** How far the wires reach past the dark circle, compared with its radius. */
const RIM_RINGS = [1.09, 1.22, 1.4] as const;
const DEEP_RINGS = 9;
/** How far the bottom of the funnel sits below the middle, in pixels. */
const DEPTH = 88;

/**
 * What is left of Gargantua in Reality View: a faint grid of wires. The rings
 * get closer together and slide down a little, so it looks like a funnel that
 * you peek into from above.
 */
export class WireFunnel {
  private readonly lines: Phaser.GameObjects.Graphics;

  constructor(scene: Phaser.Scene) {
    this.lines = scene.add.graphics();
  }

  /** @param strength 0 is nothing. On the way to 1 it draws itself, rim first. */
  show(strength: number): void {
    this.lines.clear();
    if (strength <= 0) return;

    const levels = [
      ...[...RIM_RINGS].reverse().map((size) => ({ size, depth: 0, light: 0.42 / size ** 3 })),
      ...Array.from({ length: DEEP_RINGS }, (_, index) => {
        const deep = index / DEEP_RINGS;
        return { size: (1 - deep) ** 1.35, depth: DEPTH * deep ** 1.5, light: 0.62 - 0.34 * deep };
      }),
    ];

    levels.forEach((level, index) => {
      // Each ring waits for the one before it.
      const order = index / levels.length;
      const light = level.light * clamp01((strength - order * 0.6) / 0.4);
      if (light <= 0) return;
      this.ring(level.size, level.depth, light);
      const next = levels[index + 1];
      if (next) this.spokes(level, next, light * 0.62);
    });
  }

  private at(turn: number, size: number, depth: number): Point {
    const radius = ENDING.endDarkRadius * size;
    return {
      x: VIEW.width / 2 + Math.cos(turn) * radius,
      y: VIEW.height / 2 + Math.sin(turn) * radius + depth,
    };
  }

  private ring(size: number, depth: number, light: number): void {
    this.lines.lineStyle(size === 1 ? 1.8 : 1.1, COLOR, light);
    this.lines.beginPath();
    for (let corner = 0; corner <= CORNERS; corner++) {
      const { x, y } = this.at((corner / CORNERS) * Math.PI * 2, size, depth);
      if (corner === 0) this.lines.moveTo(x, y);
      else this.lines.lineTo(x, y);
    }
    this.lines.strokePath();
  }

  private spokes(
    outer: { size: number; depth: number },
    inner: { size: number; depth: number },
    light: number,
  ): void {
    this.lines.lineStyle(0.9, COLOR, light);
    for (let spoke = 0; spoke < SPOKES; spoke++) {
      const turn = (spoke / SPOKES) * Math.PI * 2;
      const from = this.at(turn, outer.size, outer.depth);
      const to = this.at(turn, inner.size, inner.depth);
      this.lines.lineBetween(from.x, from.y, to.x, to.y);
    }
  }
}
