import type { Adventure, WindZone } from '../../data/adventure';
import { canSee } from '../../view';
import { DEPTH, type ArtKit, type Living, type Moment } from '../kit';
import { Random } from '../random';

const PICTURE = { width: 128, height: 8 };
/** One streak for about this many pixels of a zone. */
const SPACING = 46;

interface Streak {
  image: Phaser.GameObjects.Image;
  zone: WindZone;
  x: number;
  y: number;
  pace: number;
  phase: number;
}

/** Thin streaks of dust that show where the wind blows, and which way. */
export class WindArt implements Living {
  private readonly streaks: Streak[] = [];
  private blown = 0;

  /** @param strengthOf how hard it blows right now, from 0 to 1 */
  constructor(
    private readonly kit: ArtKit,
    { winds }: Adventure,
    private readonly strengthOf: () => number,
  ) {
    const { scene, stage, pictures, terrain } = kit;
    const random = new Random(`${kit.planet.id} wind`);
    const picture = pictures.paint(PICTURE.width, PICTURE.height, paintStreak);
    for (const zone of winds) {
      const width = zone.to - zone.from;
      for (let i = 0; i < width / SPACING; i++) {
        const x = random.between(0, width);
        const lowest = zone.above ?? terrain.groundY(zone.from + x) - 14;
        this.streaks.push({
          image: stage.addPainted(scene.add.image(0, 0, picture).setVisible(false), DEPTH.air - 4),
          zone,
          x,
          y: lowest - random.between(0, Math.min(330, lowest - (zone.below ?? -Infinity))),
          pace: random.between(0.75, 1.3),
          phase: random.between(0, 6),
        });
      }
    }
  }

  update(moment: Moment): void {
    const { seconds, time } = moment;
    const strength = this.strengthOf();
    const isStill = this.kit.isStill();
    if (!isStill) this.blown += seconds * (120 + 420 * strength);
    for (const { image, zone, x, y, pace, phase } of this.streaks) {
      const width = zone.to - zone.from;
      const way = Math.sign(zone.push);
      const along = (((x + way * this.blown * pace) % width) + width) % width;
      const place = zone.from + along;
      const isInView = canSee(moment, place, 80);
      image.setVisible(isInView);
      if (!isInView) continue;
      // Soft at both ends of the zone, so no streak pops in or out.
      const edge = Math.min(1, along / 90, (width - along) / 90);
      image
        .setPosition(place, y + (isStill ? 0 : Math.sin(time * 1.4 + phase) * 7))
        .setScale((0.6 + strength * 0.8) * way, 1)
        .setAlpha(edge * (0.2 + 0.5 * strength));
    }
  }
}

/** Thin at the back and thicker at the front, so it seems to point ahead. */
function paintStreak(context: CanvasRenderingContext2D): void {
  const { width, height } = PICTURE;
  const light = context.createLinearGradient(0, 0, width, 0);
  light.addColorStop(0, 'rgba(255, 236, 214, 0)');
  light.addColorStop(0.75, 'rgba(255, 236, 214, 0.75)');
  light.addColorStop(1, 'rgba(255, 236, 214, 0)');
  context.fillStyle = light;
  context.beginPath();
  context.moveTo(0, height / 2);
  context.quadraticCurveTo(width * 0.8, 0.5, width, height / 2);
  context.quadraticCurveTo(width * 0.8, height - 0.5, 0, height / 2);
  context.fill();
}
