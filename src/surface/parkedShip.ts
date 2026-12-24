import type { ArtKit, WorldArt } from '../art/kit';
import { DEPTH } from '../art/kit';
import { createShip } from '../art/ship';
import { VIEW } from '../config/tuning';
import type { Planet } from '../data/types';

/** The color of the local starlight on the edge of the hull. */
const STARLIGHT: Readonly<Record<Planet['terrain'], number>> = {
  twilight: 0xff9a5c,
  ice: 0xff8f6a,
  lava: 0xffd9a0,
};

/** The ship, waiting where you landed. We made it up, so Reality View shows wires. */
export function addParkedShip(kit: ArtKit, world: WorldArt): void {
  const { scene, stage, planet, terrain, isStill } = kit;
  const { shipX } = planet.layout;
  const y = terrain.groundY(shipX);
  const isStarOnTheLeft = world.star().x < VIEW.width / 2;
  const painted = createShip(scene, { style: 'painted', calm: isStill() })
    .setPosition(shipX, y)
    .setStarlight(STARLIGHT[planet.terrain], isStarOnTheLeft ? 'left' : 'right');
  const wire = createShip(scene, { style: 'wire', calm: isStill() }).setPosition(shipX, y);
  stage.addPainted(painted, DEPTH.ship);
  stage.addHonest(wire, DEPTH.ship);
}
