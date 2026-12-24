import type { ArtKit, WorldArt } from '../art/kit';
import { DEPTH } from '../art/kit';
import { createShip, RESTING_LEGS, type Ship } from '../art/ship';
import { SHIP, VIEW } from '../config/tuning';
import type { Planet } from '../data/types';

/** The color of the local starlight on the edge of the hull. */
const STARLIGHT: Readonly<Record<Planet['terrain'], number>> = {
  twilight: 0xff9a5c,
  ice: 0xff8f6a,
  lava: 0xffd9a0,
};

/** The ship, waiting where you landed. We made it up, so Reality View shows wires. */
export class ParkedShip {
  private readonly ships: readonly Ship[];
  private readonly groundY: number;
  /** Seconds since the engine started. Undefined while the ship is waiting. */
  private flying: number | undefined;

  constructor({ scene, stage, planet, terrain, isStill }: ArtKit, world: WorldArt) {
    const { shipX } = planet.layout;
    this.groundY = terrain.groundY(shipX);
    const isStarOnTheLeft = world.star().x < VIEW.width / 2;
    const painted = createShip(scene, { style: 'painted', calm: isStill() });
    const wire = createShip(scene, { style: 'wire', calm: isStill() });
    painted.setStarlight(STARLIGHT[planet.terrain], isStarOnTheLeft ? 'left' : 'right');
    stage.addPainted(painted, DEPTH.ship);
    stage.addHonest(wire, DEPTH.ship);
    this.ships = [painted, wire];
    for (const ship of this.ships) ship.setPosition(shipX, this.groundY);
  }

  /** Someone is on board. Up we go. */
  liftOff(): void {
    this.flying = 0;
    for (const ship of this.ships) ship.setPilot(true).setFlame(1);
  }

  /** Call every frame. */
  update(seconds: number): void {
    if (this.flying === undefined) return;
    this.flying += seconds;
    // The engine pushes for a moment before the feet leave the ground.
    const inTheAir = Math.max(0, this.flying - SHIP.engineSeconds);
    const height = (SHIP.liftOff / 2) * inTheAir ** 2;
    const legs = RESTING_LEGS * Math.max(0, 1 - inTheAir * 4);
    for (const ship of this.ships) ship.setLegs(legs).setY(this.groundY - height);
  }
}
