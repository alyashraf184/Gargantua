import type { DrawTarget } from '../kit';
import { addLookout } from '../props';

/** The star itself is part of the sky. Here it only gets a lookout and a ring. */
export const drawStarTarget: DrawTarget = ({ kit, x, y, world }) => {
  addLookout(kit, x + 34, y, true);
  return {
    ring: () => {
      const star = world.star();
      return { ...star, radius: star.radius + 16 };
    },
  };
};
