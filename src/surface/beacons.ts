import { DEPTH, type ArtKit, type Moment } from '../art/kit';

const SIZE = 30;
/** How far above the ground a sign floats. */
const HEIGHT = 104;

/** A place that can have a sign above it. */
export interface BeaconSpot {
  id: string;
  x: number;
  y: number;
}

/** Small floating signs that say: there is something to do here. */
export class Beacons {
  private readonly beacons: (BeaconSpot & { image: Phaser.GameObjects.Image })[];

  constructor(
    private readonly kit: ArtKit,
    spots: readonly BeaconSpot[],
  ) {
    const picture = kit.pictures.paint(SIZE * 2, SIZE * 2, paintSign);
    this.beacons = spots.map(({ id, x, y }) => ({
      id,
      x,
      y: y - HEIGHT,
      image: kit.scene.add
        .image(x, y - HEIGHT, picture)
        .setScale(0.5)
        .setAlpha(0)
        .setDepth(DEPTH.marks),
    }));
  }

  update({ seconds, time }: Moment, isShown: (id: string) => boolean): void {
    this.beacons.forEach(({ id, y, image }, i) => {
      const goal = isShown(id) ? 0.92 : 0;
      image.setAlpha(image.alpha + (goal - image.alpha) * Math.min(1, seconds * 8));
      image.setY(this.kit.isStill() ? y : y + Math.sin(time * 1.9 + i) * 5);
    });
  }
}

/** A diamond inside a diamond, drawn at twice its size to stay sharp. */
function paintSign(context: CanvasRenderingContext2D): void {
  context.scale(2, 2);
  context.translate(SIZE / 2, SIZE / 2);
  context.lineJoin = 'round';
  const trace = (half: number): void => {
    context.beginPath();
    for (const [x, y] of [[0, -half], [half * 0.72, 0], [0, half], [-half * 0.72, 0]]) {
      context.lineTo(x, y);
    }
    context.closePath();
  };
  trace(10.5);
  context.lineWidth = 5;
  context.strokeStyle = 'rgba(20, 13, 30, 0.6)';
  context.stroke();
  context.lineWidth = 2;
  context.strokeStyle = '#fff4dc';
  context.stroke();
  trace(4);
  context.fillStyle = '#fff4dc';
  context.fill();
}
