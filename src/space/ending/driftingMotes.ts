import type Phaser from 'phaser';
import { VIEW } from '../../config/tuning';
import type { Point } from '../../logic/lens';

interface Mote {
  /** Its direction, seen from the middle. */
  x: number;
  y: number;
  /** 1 is far away, 0 is right at the window. */
  distance: number;
  light: number;
}

const COUNT = 34;
/** How many times a speck of dust travels the whole way during the flight. */
const TRIPS = 11;

/** Specks of dust that slowly drift past. Without them you would not feel that you move. */
export class DriftingMotes {
  private readonly dots: Phaser.GameObjects.Graphics;
  private readonly motes: Mote[];

  constructor(scene: Phaser.Scene) {
    this.dots = scene.add.graphics();
    this.motes = Array.from({ length: COUNT }, (_, index) => {
      const turn = index * 2.4;
      const spread = 90 + ((index * 67) % 150);
      return {
        x: Math.cos(turn) * spread,
        y: Math.sin(turn) * spread * 0.7,
        distance: (index + 0.5) / COUNT,
        light: 0.25 + ((index * 29) % 50) / 100,
      };
    });
  }

  /**
   * @param progress  how much of the whole flight this frame covers, 0 to 1
   * @param strength  0 hides them. Near the end nothing may shine in the dark.
   */
  update(middle: Point, progress: number, strength: number): void {
    this.hide();
    if (strength <= 0) return;
    for (const mote of this.motes) {
      mote.distance -= progress * TRIPS;
      if (mote.distance <= 0.06) mote.distance += 0.94;
      const near = 1 / (mote.distance * 1.6);
      const x = middle.x + mote.x * near;
      const y = middle.y + mote.y * near;
      if (x < -10 || y < -10 || x > VIEW.width + 10 || y > VIEW.height + 10) continue;
      const fadeIn = Math.min(1, (1 - mote.distance) * 4);
      this.dots.fillStyle(0xffe2cf, mote.light * fadeIn * strength * 0.5);
      this.dots.fillCircle(x, y, Math.min(2.4, 0.5 + near * 0.32));
    }
  }

  hide(): void {
    this.dots.clear();
  }

  dispose(): void {
    this.dots.destroy();
  }
}
