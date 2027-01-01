import { VIEW } from '../config/tuning';
import type { Terrain } from '../logic/terrain';
import { DEPTH, type ArtKit, type Moment, type SkyArt } from './kit';
import { Random } from './random';
import { paintSky, paintStars, SKY_SCALE, type SkyLook } from './sky';
import { Star } from './star';
import { STAR_LOOKS } from './starLooks';

/** The painted sky of one world, with its star. */
export interface SkyPlan {
  /** A bit larger than the view, because it moves slightly while you walk. */
  width: number;
  height: number;
  /** Where the star is in this picture, and how large it looks. */
  star: { x: number; y: number; radius: number };
  /** Its rings of color always lie around the star. */
  look: Omit<SkyLook, 'center'>;
  /** Tiny stars far away, for a sky that is dark enough to show them. */
  farStars?: {
    seed: string;
    /** They reach down to here. */
    height: number;
    count: number;
    /** How visible they are. Both numbers run from 0 to 1, from the left and from the top. */
    brightnessAt: (x: number, y: number) => number;
  };
  /** If the color of the planet was measured, Reality View shows it: from the top of the view to its bottom. */
  measured?: readonly [string, string];
  /** How far the picture is moved up or down. It stays where it is if left out. */
  heightAt?: (moment: Moment, terrain: Terrain) => number;
}

/** The star was really measured, so it is there in Reality View. The colors of the sky are mostly ours. */
export function addSky(kit: ArtKit, plan: SkyPlan): SkyArt {
  const { scene, stage, pictures, planet, terrain, isStill } = kit;
  const { width, height, look, farStars, measured } = plan;
  const { x: starX, y: starY, radius } = plan.star;
  const colors = pictures.paintSoft(width / SKY_SCALE, height / SKY_SCALE, (context) =>
    paintSky(context, { ...look, center: { x: starX, y: starY } }),
  );
  const backdrop = [stage.addPainted(scene.add.image(0, 0, colors).setScale(SKY_SCALE), DEPTH.sky)];
  if (farStars) {
    const { seed, count, brightnessAt } = farStars;
    const field = { width, height: farStars.height };
    const dots = pictures.paint(field.width, field.height, (context) =>
      paintStars(context, field, new Random(seed), count, brightnessAt),
    );
    backdrop.push(stage.addPainted(scene.add.image(0, 0, dots), DEPTH.sky + 1));
  }
  for (const image of backdrop) image.setOrigin(0).setScrollFactor(0);
  if (measured) {
    const plain = pictures.paintSoft(4, VIEW.height, (context) => {
      const fade = context.createLinearGradient(0, 0, 0, VIEW.height);
      measured.forEach((color, i) => fade.addColorStop(i, color));
      context.fillStyle = fade;
      context.fillRect(0, 0, 4, VIEW.height);
    });
    const image = scene.add.image(0, 0, plain).setOrigin(0).setDisplaySize(VIEW.width, VIEW.height);
    stage.addHonest(image.setScrollFactor(0), DEPTH.sky);
  }

  const star = new Star(scene, { ...STAR_LOOKS[planet.terrain], radius }, isStill);
  stage.addMeasured(star.shape.setScrollFactor(0), DEPTH.skyObjects);

  return {
    star: () => ({ x: star.shape.x, y: star.shape.y, radius }),
    update(moment: Moment): void {
      const x = -moment.along * (width - VIEW.width);
      const y = plan.heightAt?.(moment, terrain) ?? 0;
      for (const image of backdrop) image.setPosition(x, y);
      star.shape.setPosition(x + starX, y + starY);
      star.dusk = moment.dusk;
    },
  };
}
