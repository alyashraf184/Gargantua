import type { ArtKit, Moment, ScreenSpot, VolcanoArt } from '../art/kit';
import { VIEW } from '../config/tuning';
import type { ScanTarget } from '../data/types';
import type { Terrain } from '../logic/terrain';
import type { WorldLabel } from '../ui/worldLabels';

/** The tag of the ocean is at the first of these spots where there is water. */
const OCEAN_SPOTS = [0.5, 0.35, 0.65, 0.2, 0.8] as const;
/** Below the buttons, if the surface is higher up than that. */
const OCEAN_TOP = 170;

/**
 * The name tags of Reality View: what each thing is, and how sure we are.
 *
 * @param spotOf where a target is on the screen
 * @param isFound whether its name may be shown already
 * @param volcano the one on the horizon, on planets that have one
 */
export function honestLabels(
  { planet, terrain }: ArtKit,
  moment: Moment,
  spotOf: (target: ScanTarget) => ScreenSpot | undefined,
  isFound: (target: ScanTarget) => boolean,
  volcano?: VolcanoArt,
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

  // These three were invented for the game, wherever you go.
  const { shipX } = planet.layout;
  const { explorer, scrollX, scrollY } = moment;
  const onScreen = (x: number, y: number) => ({ x: x - scrollX, y: y - scrollY });
  // Below the feet, where it can never cover the explorer.
  add({ id: 'you', text: 'You', tag: 'imagined', ...onScreen(explorer.x, explorer.y + 62) });
  const ship = onScreen(shipX, terrain.groundY(shipX));
  if (ship.y > 0) add({ id: 'ship', text: 'Your ship', tag: 'imagined', x: ship.x, y: ship.y - 112 });
  const water = findWater(terrain, moment);
  if (water) add({ id: 'ocean', text: 'This ocean', tag: 'theory', ...onScreen(water.x, water.y) });
  if (volcano) add({ id: 'volcano', text: 'A volcano', tag: 'theory', ...volcano.label(moment) });
  add({ id: 'land', text: 'This landscape', tag: 'imagined', x: 200, y: VIEW.height - 60 });
  const { sky } = terrain;
  if (sky) {
    // Nobody has seen this sky from the inside, but the color of the whole planet was measured.
    add({ id: 'blue', text: 'This blue', tag: 'measured', x: 470, y: 118 });
    if (sky.hot > scrollY) add({ id: 'heat', text: 'Too hot for your suit', tag: 'imagined', x: 640, y: sky.hot - scrollY });
  }
  return labels;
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
