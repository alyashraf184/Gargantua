import type Phaser from 'phaser';
import { STAR_MAP } from '../config/tuning';
import type { Point } from '../logic/lens';
import type { MapSpot, SystemSpot } from '../logic/starMapLayout';
import { Marble } from './marble';
import { addStarDisc } from './starDisc';

const LINE_COLOR = 0xd9cbe6;
const DOT_COLOR = 0xcbb8cf;
const CHOSEN_COLOR = 0xffb27a;
const STEPS = 120;

/** Draws one star system on the map: its star, the orbits and the planets. */
export class SystemView {
  private readonly marbles: Marble[];
  private readonly chosenOrbit: Phaser.GameObjects.Graphics;
  private isStill = false;

  constructor(
    scene: Phaser.Scene,
    private readonly spot: SystemSpot,
  ) {
    const lines = scene.add.graphics();
    for (const dot of spot.dots) drawOrbit(lines, spot, dot, LINE_COLOR, 0.2);
    for (const planet of spot.planets) drawOrbit(lines, spot, planet, LINE_COLOR, 0.42);
    this.chosenOrbit = scene.add.graphics();

    const { value: kelvin } = spot.system.starTemperatureK;
    addStarDisc(scene, spot, spot.starSize, kelvin, () => this.isStill);
    for (const dot of spot.dots) {
      lines.fillStyle(DOT_COLOR, 0.12).fillCircle(dot.x, dot.y, dot.size * 2.2);
      lines.fillStyle(DOT_COLOR, 0.6).fillCircle(dot.x, dot.y, dot.size);
    }
    this.marbles = spot.planets.map((place) =>
      new Marble(scene, place.planet, place, place.size).lightFrom(spot),
    );
  }

  /** Light up the orbit of one planet, or of none. */
  choose(planetId: string | undefined): void {
    this.chosenOrbit.clear();
    const chosen = this.spot.planets.find(({ planet }) => planet.id === planetId);
    if (chosen) drawOrbit(this.chosenOrbit, this.spot, chosen, CHOSEN_COLOR, 0.95);
  }

  /** Reduced motion: nothing turns and nothing flows. */
  setStill(isStill: boolean): void {
    this.isStill = isStill;
    for (const marble of this.marbles) marble.spin = isStill ? 0 : 0.035;
  }
}

/** An orbit is brightest right behind its planet and fades out, like a wake. */
function drawOrbit(
  lines: Phaser.GameObjects.Graphics,
  star: Point,
  { orbit, angle }: MapSpot,
  color: number,
  strength: number,
): void {
  const at = (step: number): Point => {
    const turn = angle - (step / STEPS) * Math.PI * 2;
    return {
      x: star.x + Math.cos(turn) * orbit,
      y: star.y + Math.sin(turn) * orbit * STAR_MAP.orbitTilt,
    };
  };
  for (let step = 0; step < STEPS; step++) {
    const from = at(step);
    const to = at(step + 1);
    lines.lineStyle(1.25, color, strength * (0.22 + 0.78 * Math.exp((-3.4 * step) / STEPS)));
    lines.lineBetween(from.x, from.y, to.x, to.y);
  }
}
