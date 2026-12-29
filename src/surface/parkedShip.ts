import { createGlow } from '../art/glow';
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
  storm: 0xffa582,
  deep: 0xffb096,
  bare: 0xff9468,
  floes: 0xffbea0,
  ash: 0xffa45e,
  blue: 0xffe4b8,
};

/** The engine lights up the ground and throws up dust as long as it is not higher than this. */
const NEAR_GROUND = 170;
/** Seconds between two little clouds of dust. */
const DUST_EVERY = 0.07;

/** The ship, waiting where you landed. We made it up, so Reality View shows wires. */
export class ParkedShip {
  private readonly ships: readonly Ship[];
  private readonly groundY: number;
  /** The light of the engine on the ground. */
  private readonly light: Phaser.GameObjects.Image;
  /** Seconds since the engine started. Undefined while the ship is waiting. */
  private flying: number | undefined;
  private untilDust = 0;

  constructor(
    { scene, stage, planet, terrain, isStill }: ArtKit,
    private readonly world: WorldArt,
  ) {
    const { shipX } = planet.layout;
    this.groundY = terrain.groundY(shipX);
    const isStarOnTheLeft = world.star().x < VIEW.width / 2;
    const painted = createShip(scene, { style: 'painted', calm: isStill });
    const wire = createShip(scene, { style: 'wire', calm: isStill });
    painted.setStarlight(STARLIGHT[planet.terrain], isStarOnTheLeft ? 'left' : 'right');
    stage.addPainted(painted, DEPTH.ship);
    stage.addHonest(wire, DEPTH.ship);
    this.ships = [painted, wire];
    for (const ship of this.ships) ship.setPosition(shipX, this.groundY).setGround(0);
    this.light = stage.addPainted(createGlow(scene, 0xffa566, shipX, this.groundY).setVisible(false), DEPTH.ship - 1);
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
    for (const ship of this.ships) ship.setLegs(legs).setY(this.groundY - height).setGround(height);
    this.stirGround(Math.max(0, 1 - height / NEAR_GROUND), seconds);
  }

  /** @param strength 1 right above the ground, and 0 far away from it */
  private stirGround(strength: number, seconds: number): void {
    const { light, world } = this;
    // The engine needs a moment to get going.
    const power = Math.min(1, (this.flying ?? 0) / 0.12);
    light.setVisible(strength > 0).setDisplaySize(420, 80).setAlpha(0.9 * strength * power);
    this.untilDust -= seconds;
    if (this.untilDust > 0 || strength < 0.15) return;
    this.untilDust = DUST_EVERY;
    for (const side of [-1, 1]) world.puffs.burst(light.x + side * 30, this.groundY, strength * 0.5);
  }
}
