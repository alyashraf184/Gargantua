/**
 * Bending light, the simple way.
 *
 * Something very heavy bends the light that passes close to it, so we see the
 * stars behind it in the wrong places. Two circles describe the whole effect:
 * the dark circle in the middle, and a bigger "ring" where the light of a star
 * exactly behind it would be smeared out all the way around.
 *
 * The star field on the graphics card (space/deepFieldGlsl.ts) asks the
 * question backwards: "I look at this pixel, so where does its light come
 * from?" The answer is a point closer to the middle, by ringRadius squared
 * divided by the distance. The code below undoes exactly that. It is for
 * everything that has to follow the stars, such as their labels.
 */

export interface Point {
  x: number;
  y: number;
}

/** A star is at `place`. Where do we see it? */
export function seenPlaceOf(place: Point, center: Point, ringRadius: number): Point {
  const x = place.x - center.x;
  const y = place.y - center.y;
  const distance = Math.hypot(x, y);
  // Exactly behind the middle, its light is a full ring. Any point on it will do.
  if (distance < 1e-6) return { x: center.x + ringRadius, y: center.y };
  const seenDistance = (distance + Math.sqrt(distance ** 2 + 4 * ringRadius ** 2)) / 2;
  const share = seenDistance / distance;
  return { x: center.x + x * share, y: center.y + y * share };
}
