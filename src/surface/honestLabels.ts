import type { ArtKit, Moment, ScreenSpot } from '../art/kit';
import { VIEW } from '../config/tuning';
import type { ScanTarget } from '../data/types';
import type { WorldLabel } from '../ui/worldLabels';

/**
 * The name tags of Reality View: what each thing is, and how sure we are.
 *
 * @param spotOf where a target is on the screen
 * @param isFound whether its name may be shown already
 */
export function honestLabels(
  { planet, terrain }: ArtKit,
  moment: Moment,
  spotOf: (target: ScanTarget) => ScreenSpot | undefined,
  isFound: (target: ScanTarget) => boolean,
): WorldLabel[] {
  const labels: WorldLabel[] = [];
  const add = (label: WorldLabel): void => {
    if (label.x > 0 && label.x < VIEW.width && label.y < VIEW.height) labels.push(label);
  };

  for (const target of planet.targets) {
    const spot = spotOf(target);
    if (!spot) continue;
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
  add({
    id: 'ship',
    text: 'Your ship',
    tag: 'imagined',
    ...onScreen(shipX, terrain.groundY(shipX) - 112),
  });
  add({ id: 'land', text: 'This landscape', tag: 'imagined', x: 200, y: VIEW.height - 60 });
  return labels;
}
