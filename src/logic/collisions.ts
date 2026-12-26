import { BODY } from '../config/adventureTuning';
import { MOVE } from '../config/tuning';
import { isOverLedge, ledgeY, type Terrain } from './terrain';
import type { Walker } from './walker';

/**
 * Everything that stops a body: cliffs, walls, blocks, the end of the world and
 * the ground. Walking and swimming use the same rules.
 */

/** Feet may hang over a ledge's end by this much. */
const LEDGE_MARGIN = 8;
/** If the body ends up inside a wall it is nudged out this far per tick. */
const MAX_NUDGE = 3;

/** Stops the body at everything that stands in its way to the left and right. */
export function stopAtSides(walker: Walker, terrain: Terrain): void {
  stopAtCliffs(walker, terrain);
  terrain.walls.forEach((wall, index) => {
    if (terrain.goneWalls.has(index)) return;
    if (walker.y <= wall.top || walker.y > wall.bottom + MOVE.stepUp) return;
    pushOut(walker, wall);
  });
  for (const { x, y, width, height } of terrain.blocks) {
    const isBeside = walker.y > y + MOVE.stepUp && walker.y - BODY.height < y + height - 1;
    if (isBeside) pushOut(walker, { x, width });
  }
  stopAtWorldEdge(walker, terrain);
}

function stopAtCliffs(walker: Walker, terrain: Terrain): void {
  for (const cliff of terrain.cliffs) {
    // Walls that end near our feet are walked over instead.
    if (cliff.top >= walker.y - MOVE.stepUp) continue;
    const openSide = cliff.highSide === 'right' ? -1 : 1;
    const closest = cliff.x + openSide * MOVE.bodyHalfWidth;
    const overlap = (closest - walker.x) * openSide;
    if (overlap <= 0 || overlap > MOVE.bodyHalfWidth * 2) continue;
    walker.x += openSide * Math.min(overlap, MAX_NUDGE);
    if (walker.vx * openSide < 0) walker.vx = 0;
  }
}

/** Someone may stand right inside when a wall comes back. Out to the closer side. */
function pushOut(walker: Walker, { x, width }: { x: number; width: number }): void {
  const toLeft = walker.x - (x - MOVE.bodyHalfWidth);
  const toRight = x + width + MOVE.bodyHalfWidth - walker.x;
  if (toLeft <= 0 || toRight <= 0) return;
  const side = toLeft < toRight ? -1 : 1;
  walker.x += side * Math.min(toLeft, toRight, MAX_NUDGE);
  if (walker.vx * side < 0) walker.vx = 0;
}

function stopAtWorldEdge(walker: Walker, terrain: Terrain): void {
  const left = MOVE.bodyHalfWidth;
  const right = terrain.width - MOVE.bodyHalfWidth;
  if (walker.x < left || walker.x > right) {
    walker.x = Math.min(right, Math.max(left, walker.x));
    walker.vx = 0;
  }
}

/** Whoever drifts against the upper edge of a block gets their feet on top of it, not into it. */
export function liftOverEdges(walker: Walker, terrain: Terrain): void {
  for (const block of terrain.blocks) {
    const depth = walker.y - block.y;
    if (depth > 0 && depth <= MOVE.stepUp && isOverLedge(block, walker.x, LEDGE_MARGIN)) walker.y = block.y;
  }
}

/** Mind your head: nobody can go up through a block. */
export function stopAtCeilings(walker: Walker, terrain: Terrain, fromY: number): void {
  if (walker.vy >= 0) return;
  for (const { x, y, width, height } of terrain.blocks) {
    if (walker.x <= x - MOVE.bodyHalfWidth || walker.x >= x + width + MOVE.bodyHalfWidth) continue;
    const lowest = y + height + BODY.height;
    if (walker.y >= lowest || fromY < lowest - 1) continue;
    walker.y = lowest;
    walker.vy = 0;
  }
}

/** Returns the falling speed if the feet touched something, otherwise 0. */
export function tryToLand(walker: Walker, terrain: Terrain, fromX: number, fromY: number): number {
  let landingY = Infinity;
  let landingOn: Walker['standingOn'] = null;

  const ground = terrain.floorY(walker.x);
  if (walker.y >= ground) {
    landingY = ground;
    landingOn = 'ground';
  }
  if (walker.vy >= 0) {
    terrain.ledges.forEach((ledge, index) => {
      if (terrain.goneLedges.has(index)) return;
      if (!isOverLedge(ledge, walker.x, LEDGE_MARGIN)) return;
      const top = ledgeY(ledge, walker.x);
      const wasAbove = fromY <= ledgeY(ledge, fromX) + 1;
      if (wasAbove && walker.y >= top && top < landingY) {
        landingY = top;
        landingOn = index;
      }
    });
  }
  if (landingOn === null) return 0;

  const speed = Math.max(1, walker.vy);
  walker.y = landingY;
  walker.vy = 0;
  walker.standingOn = landingOn;
  return speed;
}

/** Keep the feet on the ground or ledge, or start falling if it ended. */
export function followSurface(walker: Walker, terrain: Terrain): void {
  let bestY = Infinity;
  let bestOn: Walker['standingOn'] = null;
  const consider = (y: number, on: 'ground' | number): void => {
    const inReach = y >= walker.y - MOVE.stepUp && y <= walker.y + MOVE.stickDown;
    if (inReach && y < bestY) {
      bestY = y;
      bestOn = on;
    }
  };

  consider(terrain.floorY(walker.x), 'ground');
  terrain.ledges.forEach((ledge, index) => {
    if (terrain.goneLedges.has(index)) return;
    if (isOverLedge(ledge, walker.x, LEDGE_MARGIN)) consider(ledgeY(ledge, walker.x), index);
  });

  walker.standingOn = bestOn;
  if (bestOn === null) walker.vy = 0;
  else walker.y = bestY;
}
