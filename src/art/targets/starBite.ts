import { systemOf } from '../../data/planets';
import { shareCovered } from '../../logic/neighbors';
import { DEPTH, type DrawTarget } from '../kit';
import { addLookout } from '../props';

/** Who takes the bite. */
const NEIGHBOR = 'f';
/** It crosses the star in this time, and takes a break before it comes back. */
const CROSSING_SECONDS = 26;
const BREAK_SECONDS = 14;
/** Its way starts and ends this many star radii from the middle. */
const FAR = 1.75;
/** It does not cross exactly in the middle. */
const HIGH = -0.18;
const SIZE = 160;

/**
 * Another planet in front of the star, with its true size compared to it. We only
 * see its night side, so it is a dark spot, and invisible next to the star.
 */
export const drawStarBite: DrawTarget = ({ kit, x, y, world }) => {
  addLookout(kit, x + 40, y, true);
  const { scene, stage, pictures, planet } = kit;
  const share = Math.sqrt(shareCovered(planet, systemOf(planet), NEIGHBOR));
  const picture = pictures.paint(SIZE, SIZE, (context) => {
    const middle = SIZE / 2;
    const radius = middle - 2;
    const shade = context.createRadialGradient(middle, middle, 0, middle, middle, radius);
    shade.addColorStop(0, '#241a33');
    shade.addColorStop(0.86, '#2a1c35');
    // A thin line of starlight that comes around the edge.
    shade.addColorStop(1, '#6b3a40');
    context.fillStyle = shade;
    context.beginPath();
    context.arc(middle, middle, radius, 0, Math.PI * 2);
    context.fill();
  });
  const disc = stage.addMeasured(scene.add.image(0, 0, picture).setScrollFactor(0), DEPTH.skyObjects + 1);

  return {
    ring: () => {
      const star = world.star();
      return { ...star, radius: star.radius + 16 };
    },
    update({ time }): void {
      const star = world.star();
      const now = time % (CROSSING_SECONDS + BREAK_SECONDS);
      const at = kit.isStill() ? 0.42 : Math.min(1, now / CROSSING_SECONDS);
      const across = (at * 2 - 1) * FAR;
      const away = Math.hypot(across, HIGH);
      // It melts away as it leaves the bright disc behind it.
      const seen = Math.min(1, Math.max(0, (1 + share * 0.7 - away) / (share * 1.2)));
      const width = star.radius * 2 * share;
      disc
        .setVisible(seen > 0)
        .setPosition(star.x + across * star.radius, star.y + HIGH * star.radius)
        .setDisplaySize(width, width)
        .setAlpha(seen);
    },
  };
};
