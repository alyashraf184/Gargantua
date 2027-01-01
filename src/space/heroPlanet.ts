import type Phaser from 'phaser';
import type { Planet } from '../data/types';
import type { Point } from '../logic/lens';
import type { MapCamera } from './mapCamera';
import { Marble } from './marble';

/** It looks out from behind the left end of the card. */
const PLACE: Point = { x: 152, y: 640 };
const RADIUS = 86;
/** Where it comes from and where it goes: out of the picture at the bottom. */
const HIDDEN_BELOW = 210;
/** It rolls in quickly and then turns very slowly. In radians per second. */
const SPINS = { arriving: 3.2, resting: 0.07 };
const SPEED = 7;

/** The planet you picked, big and close, next to its card. */
export class HeroPlanet {
  private readonly marbles = new Map<string, { marble: Marble; up: number }>();
  private wanted: string | undefined;

  constructor(
    private readonly scene: Phaser.Scene,
    private readonly camera: MapCamera,
    private readonly depth: number,
    private readonly isStill: () => boolean,
    /** Nobody can go there yet, so it is only a dark shape. */
    private readonly isLocked: (planet: Planet) => boolean = () => false,
  ) {}

  /** @param planet undefined if there is nothing to show */
  show(planet: Planet | undefined): void {
    this.wanted = planet?.id;
    if (!planet || this.marbles.has(planet.id)) return;
    const marble = new Marble(this.scene, planet, PLACE, RADIUS);
    marble.shader.setDepth(this.depth);
    marble.dark = this.isLocked(planet) ? 1 : 0;
    // Always lit from the upper right, where most of the map is.
    marble.lightFrom({ x: PLACE.x + 260, y: PLACE.y - 190 });
    this.marbles.set(planet.id, { marble, up: 0 });
  }

  update(seconds: number): void {
    const { camera } = this;
    const share = this.isStill() ? 1 : 1 - Math.exp(-SPEED * seconds);
    for (const [id, hero] of this.marbles) {
      const goal = id === this.wanted ? 1 : 0;
      hero.up += (goal - hero.up) * share;
      const { marble, up } = hero;
      marble.shader.setVisible(up > 0.01);
      if (up <= 0.01) continue;
      // Whoever leaves sinks, and whoever comes rises. So both never stand in the same place.
      const { x, y } = camera.toMap({ x: PLACE.x, y: PLACE.y + (1 - up) * HIDDEN_BELOW });
      marble.shader.setPosition(x, y);
      marble.setRadius(RADIUS / camera.closeness);
      marble.spin = this.isStill() ? 0 : SPINS.resting + (goal ? (1 - up) * SPINS.arriving : 0);
    }
  }
}
