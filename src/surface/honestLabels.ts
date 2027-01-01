import type { ArtKit, Moment, ScreenSpot, VolcanoArt } from '../art/kit';
import { VIEW } from '../config/tuning';
import { campOf } from '../data/camps';
import type { LightPath, ScanTarget } from '../data/types';
import type { Terrain } from '../logic/terrain';
import type { WorldLabel } from '../ui/worldLabels';
import { onScreen } from '../view';

/** The tag of the ocean is at the first of these spots where there is water. */
const OCEAN_SPOTS = [0.5, 0.35, 0.65, 0.2, 0.8] as const;
/** Below the buttons, if the surface is higher up than that. */
const OCEAN_TOP = 170;

/** From the edge of a circle to the middle of its name, on the screen. */
const BESIDE_CIRCLE = 165;

const pathTag = ({ shape }: LightPath): string => `path-${shape}`;

/** Whoever is carried by light only needs the name of that light. Everything else can wait. */
export const hushFor = (ridden: LightPath, labels: readonly WorldLabel[]): WorldLabel[] =>
  labels.map((it) => ({ ...it, isHushed: it.id !== pathTag(ridden) }));

/**
 * The name tags of Reality View: what each thing is, and how sure we are.
 *
 * @param spotOf where a target is on the screen
 * @param isFound whether its name may be shown already
 * @param volcano the one on the horizon, on planets that have one
 * @param paths the golden paths that can be ridden here
 */
export function honestLabels(
  { planet, terrain }: ArtKit,
  moment: Moment,
  spotOf: (target: ScanTarget) => ScreenSpot | undefined,
  isFound: (target: ScanTarget) => boolean,
  volcano?: VolcanoArt,
  paths: readonly LightPath[] = [],
): WorldLabel[] {
  const labels: WorldLabel[] = [];
  const add = (label: WorldLabel): void => {
    if (label.x > 0 && label.x < VIEW.width && label.y < VIEW.height) labels.push(label);
  };

  for (const target of planet.targets) {
    const spot = spotOf(target);
    // Without a thing in the picture, a name tag would point at nothing.
    if (!spot || spot.y + spot.radius < 0) continue;
    add({
      id: target.id,
      text: isFound(target) ? target.title : 'Not scanned yet',
      tag: target.tag,
      x: spot.x,
      y: spot.y - spot.radius,
    });
  }

  for (const path of paths) {
    const spot = nextTo(path, moment);
    if (spot.y > -40) add({ id: pathTag(path), text: path.name, tag: 'measured', ...spot });
  }

  // These three were invented for the game, wherever you go.
  const { shipX } = planet.layout;
  const { explorer } = moment;
  // Below the feet, where it can never cover the explorer.
  add({ id: 'you', text: 'You', tag: 'imagined', ...onScreen(moment, explorer.x, explorer.y + 62) });
  const ship = onScreen(moment, shipX, terrain.groundY(shipX));
  if (ship.y > 0) add({ id: 'ship', text: 'Your ship', tag: 'imagined', x: ship.x, y: ship.y - 112 });
  const camp = campOf(planet.id);
  if (camp) {
    const spot = onScreen(moment, camp.x, terrain.groundY(camp.x));
    if (spot.y > 0) add({ id: 'camp', text: "Lima's camp", tag: 'imagined', x: spot.x, y: spot.y - 106 });
  }
  const water = findWater(terrain, moment);
  if (water) add({ id: 'ocean', text: 'This ocean', tag: 'theory', ...onScreen(moment, water.x, water.y) });
  if (volcano) add({ id: 'volcano', text: 'A volcano', tag: 'theory', ...volcano.label(moment) });
  add({ id: 'land', text: 'This landscape', tag: 'imagined', x: 200, y: VIEW.height - 60 });
  const { sky } = terrain;
  if (sky) {
    // Nobody has seen this sky from the inside, but the color of the whole planet was measured.
    add({ id: 'blue', text: 'This blue', tag: 'measured', x: 470, y: 118 });
    const { y } = onScreen(moment, 0, sky.hot);
    if (y > 0) add({ id: 'heat', text: 'Too hot for your suit', tag: 'imagined', x: 640, y });
  }
  return labels;
}

/** A place for the name of a golden path, where it never covers the path or whoever rides on it. */
function nextTo({ shape, x, y, width, height }: LightPath, moment: Moment): { x: number; y: number } {
  if (shape === 'orbit') {
    const edge = onScreen(moment, x + width / 2, y - height * 0.1);
    return { x: edge.x + BESIDE_CIRCLE, y: edge.y };
  }
  // Above the brightest moment of a flare, or above the middle of a dip.
  const top = shape === 'flare' ? onScreen(moment, x + width * 0.19, y - height) : onScreen(moment, x + width / 2, y);
  return { x: top.x, y: top.y - 6 };
}

function findWater(terrain: Terrain, { scrollX, scrollY }: Moment): { x: number; y: number } | undefined {
  const { sea, blocks } = terrain;
  if (sea === undefined) return undefined;
  const y = Math.max(sea, scrollY + OCEAN_TOP);
  const isWater = (x: number): boolean =>
    terrain.groundY(x) > y && !blocks.some((it) => x > it.x && x < it.x + it.width && y >= it.y && y < it.y + it.height);
  const x = OCEAN_SPOTS.map((share) => scrollX + share * VIEW.width).find(isWater);
  return x === undefined ? undefined : { x, y };
}
