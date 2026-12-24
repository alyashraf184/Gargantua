import type { Point } from './field';
import { DEPTH, type ArtKit, type Moment } from './kit';

export interface TrailLook {
  /** Names of the pictures to use, one after the other. */
  pictures: readonly string[];
  /** Marks appear this far on both sides of the center. */
  reach: number;
  /** The oldest mark moves to the front once there are this many. */
  most: number;
  /** How far below the surface the middle of a mark sits. */
  sink: number;
}

/** Marks that your boots leave behind, close to one place. */
export class Trail {
  /** The middle of the latest marks. */
  middle: Point;
  private readonly marks: Phaser.GameObjects.Image[] = [];
  private made = 0;

  constructor(
    private readonly kit: ArtKit,
    private readonly center: Point,
    private readonly look: TrailLook,
  ) {
    this.middle = center;
  }

  update({ explorer }: Moment): void {
    const isClose = Math.abs(explorer.x - this.center.x) <= this.look.reach;
    if (explorer.stepped && isClose) this.addMark(explorer.x);
  }

  addMark(x: number): void {
    const { kit, look, marks } = this;
    const { scene, stage, terrain } = kit;
    const picture = look.pictures[this.made++ % look.pictures.length];
    const oldest = marks.length >= look.most ? marks.shift() : undefined;
    // Your weight here was measured, so the marks stay visible in Reality View.
    const mark =
      oldest ?? stage.addMeasured(scene.add.image(0, 0, picture), DEPTH.onLand + 1);
    const slope = terrain.groundY(x + 8) - terrain.groundY(x - 8);
    mark
      .setTexture(picture)
      .setPosition(x, terrain.groundY(x) + look.sink)
      .setRotation(Math.atan2(slope, 16));
    marks.push(mark);

    const latest = marks.slice(-5);
    this.middle = {
      x: latest.reduce((sum, image) => sum + image.x, 0) / latest.length,
      y: latest.reduce((sum, image) => sum + image.y, 0) / latest.length,
    };
  }
}
