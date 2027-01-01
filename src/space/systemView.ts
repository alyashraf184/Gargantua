import type Phaser from 'phaser';
import { createGlow } from '../art/glow';
import { STAR_MAP } from '../config/tuning';
import { clamp01, ramp } from '../logic/ease';
import type { Point } from '../logic/lens';
import { turnedAfter } from '../logic/orbits';
import type { MapSpot, SystemSpot } from '../logic/starMapLayout';
import { Marble } from './marble';
import { addStarDisc } from './starDisc';

const LINE_COLOR = 0xd9cbe6;
const DOT_COLOR = 0xcbb8cf;
const CHOSEN_COLOR = 0xffb27a;
const STEPS = 120;
/** The order of everything on the map, from back to front. */
export const MAP_DEPTHS = { sky: 0, wishes: 0.3, trail: 0.6, orbits: 1, stars: 1.2, behind: 1.8, planets: 2, front: 2.2, card: 3, veil: 9 };

/** Where the lamp of a camp shines on its planet, compared with the radius of the planet. */
const LAMP = { color: 0xffd08a, x: -0.3, y: 0.36, size: 26 };
/** When you arrive, the stars light up, the orbits draw themselves, and the planets appear. In seconds. */
const ARRIVES = { star: 0.45, orbit: 0.75, every: 0.07, planet: 0.42 };
/** On every orbit, a small light runs as fast as the real planet, compared with all the others. */
const RUNNER = { tail: 16, chosenTail: 34 };
/** How much bigger a planet gets when you point at it, and when it is picked. */
const SWELLS = { pointed: 1.13, chosen: 1.08 };
/** The light on the path needs about this long to the next planet. Then the planet lights up. In seconds. */
const WAKES = { after: 2.4, seconds: 1.1 };
/** How fast they turn, in radians per second. */
const SPINS = { resting: 0.05, chosen: 0.24, pointed: 0.9 };

interface Shown {
  spot: MapSpot & { planet: { id: string } };
  marble: Marble;
  /** The lamp of Lima's camp, if you have turned it on again. You can see it from space. */
  lamp: Phaser.GameObjects.Image | undefined;
  /** Its size right now, compared with its usual one, and how fast that changes. */
  swell: number;
  speed: number;
}

/** Draws one star system on the map: its star, the orbits and the planets. */
export class SystemView {
  private readonly shown: Shown[];
  private readonly star: Phaser.GameObjects.Shader;
  /** The orbits of the planets you can visit. They only change while they are being drawn. */
  private readonly lines: Phaser.GameObjects.Graphics;
  private readonly moving: Phaser.GameObjects.Graphics;
  private isStill = false;
  private elapsed = 0;
  /** Seconds since you picked something here. */
  private chosenFor = 0;
  private chosen: string | undefined;
  private pointed: string | undefined;
  private isDrawn = false;

  constructor(
    scene: Phaser.Scene,
    private readonly spot: SystemSpot,
    /** The planet where we come from. It is there from the first moment on. */
    private readonly home?: string,
    /** The planets where a lamp is on, by their id. */
    lit: ReadonlySet<string> = new Set(),
    /** The planets that nobody can visit yet, and the one that has just opened. */
    private readonly story: { locked: ReadonlySet<string>; opens?: string } = { locked: new Set() },
  ) {
    const { orbits, stars, planets } = MAP_DEPTHS;
    this.lines = scene.add.graphics().setDepth(orbits);
    this.moving = scene.add.graphics().setDepth(orbits);
    const { value: kelvin } = spot.system.starTemperatureK;
    this.star = addStarDisc(scene, spot, spot.starSize, kelvin, () => this.isStill).setDepth(stars);
    this.shown = spot.planets.map((place) => {
      const marble = new Marble(scene, place.planet, place, place.size).lightFrom(spot);
      marble.shader.setDepth(planets);
      const lamp = lit.has(place.planet.id) ? scene.add.existing(createGlow(scene, LAMP.color)).setDepth(planets + 0.05) : undefined;
      return { spot: place, marble, lamp, swell: 0, speed: 0 };
    });
  }

  /** Light up the orbit of one planet, or of none. */
  choose(planetId: string | undefined): void {
    const isHere = this.shown.some(({ spot }) => spot.planet.id === planetId);
    const next = isHere ? planetId : undefined;
    if (next === this.chosen) return;
    this.chosen = next;
    this.chosenFor = 0;
  }

  /** The mouse is above this planet, or above none. */
  point(planetId: string | undefined): void {
    this.pointed = planetId;
  }

  /** Reduced motion: nothing turns and nothing flows. */
  setStill(isStill: boolean): void {
    this.isStill = isStill;
  }

  update(seconds: number): void {
    this.elapsed += seconds;
    this.chosenFor += seconds;
    this.drawLines();
    this.drawMoving();
    this.lightStar();
    this.shown.forEach((it, i) => this.turnPlanet(it, i, seconds));
  }

  /** How much of its way an orbit has drawn itself. The outer ones come later. */
  private orbitShare(index: number): number {
    const from = 0.12 + index * ARRIVES.every;
    return this.isStill ? 1 : ramp(this.elapsed, from, from + ARRIVES.orbit);
  }

  private drawLines(): void {
    if (this.isDrawn) return;
    const { lines, spot } = this;
    lines.clear();
    let isDone = true;
    spot.planets.forEach((planet, i) => {
      const share = this.orbitShare(i);
      isDone &&= share === 1;
      drawOrbit(lines, spot, planet, LINE_COLOR, 0.42, share);
    });
    this.isDrawn = isDone;
  }

  private drawMoving(): void {
    const { moving, spot, isStill } = this;
    const time = isStill ? 0 : this.elapsed;
    moving.clear();
    // The neighbors that nobody can visit really go around, with the speed that belongs to their orbit.
    spot.dots.forEach((dot, i) => {
      const angle = dot.angle + turnedAfter(time, dot.yearDays);
      const share = this.orbitShare(spot.planets.length + i);
      drawOrbit(moving, spot, { ...dot, angle }, LINE_COLOR, 0.2, share);
      const { x, y } = placeOn(spot, dot.orbit, angle);
      moving.fillStyle(DOT_COLOR, 0.12 * share).fillCircle(x, y, dot.size * 2.2);
      moving.fillStyle(DOT_COLOR, 0.6 * share).fillCircle(x, y, dot.size);
    });
    for (const [i, planet] of spot.planets.entries()) {
      const isChosen = planet.planet.id === this.chosen;
      const isPointed = planet.planet.id === this.pointed;
      if (isChosen || isPointed) {
        const share = isStill || !isChosen ? 1 : ramp(this.chosenFor, 0, 0.6);
        drawOrbit(moving, spot, planet, CHOSEN_COLOR, isChosen ? 0.95 : 0.4, share);
      }
      if (!isStill && this.orbitShare(i) === 1) this.drawRunner(planet, isChosen, time);
    }
  }

  private drawRunner({ orbit, angle, yearDays }: MapSpot, isChosen: boolean, time: number): void {
    const { moving, spot } = this;
    const at = angle + turnedAfter(time, yearDays);
    const pieces = isChosen ? RUNNER.chosenTail : RUNNER.tail;
    const color = isChosen ? 0xffe2bd : 0xe9dcf2;
    const solid = isChosen ? 0.95 : 0.4;
    let from = placeOn(spot, orbit, at);
    for (let i = 1; i <= pieces; i++) {
      const to = placeOn(spot, orbit, at - i * 0.028);
      moving.lineStyle(isChosen ? 2.6 : 1.7, color, solid * (1 - i / pieces) ** 1.6);
      moving.lineBetween(from.x, from.y, to.x, to.y);
      if (i === 1) moving.fillStyle(color, solid).fillCircle(from.x, from.y, isChosen ? 2.6 : 1.6);
      from = to;
    }
  }

  private lightStar(): void {
    const share = this.isStill ? 1 : bounceIn(this.elapsed / ARRIVES.star);
    const { width } = this.star;
    this.star.setDisplaySize(width * share, width * share);
  }

  /** Locked planets are dark. And when the light of Lima reaches a new one, it wakes up. */
  private darknessOf(id: string): number {
    const { locked, opens } = this.story;
    if (id === opens && !this.isStill) return 1 - ramp(this.elapsed, WAKES.after, WAKES.after + WAKES.seconds);
    return locked.has(id) ? 1 : 0;
  }

  private turnPlanet(it: Shown, index: number, seconds: number): void {
    const { spot, marble } = it;
    marble.dark = this.darknessOf(spot.planet.id);
    const [isChosen, isPointed] = [spot.planet.id === this.chosen, spot.planet.id === this.pointed];
    if (this.isStill) {
      it.swell = 1;
      marble.spin = 0;
    } else {
      const isHome = spot.planet.id === this.home;
      const from = isHome ? -ARRIVES.planet : 0.12 + index * ARRIVES.every + ARRIVES.orbit * 0.45;
      const arrived = bounceIn((this.elapsed - from) / ARRIVES.planet);
      const goal = arrived * (isPointed ? SWELLS.pointed : isChosen ? SWELLS.chosen : 1);
      if (it.swell === 0 && isHome) it.swell = 1;
      else if (arrived < 1 && this.elapsed < from + ARRIVES.planet) it.swell = goal;
      else {
        // Like a soft spring: it goes a little too far, and comes back.
        it.speed += ((goal - it.swell) * 190 - it.speed * 15) * Math.min(seconds, 0.03);
        it.swell += it.speed * Math.min(seconds, 0.03);
      }
      const spin = isPointed ? SPINS.pointed : isChosen ? SPINS.chosen : SPINS.resting;
      marble.spin += (spin - marble.spin) * (1 - Math.exp(-3 * seconds));
    }
    marble.shader.setVisible(it.swell > 0.02);
    marble.setRadius(spot.size * it.swell);
    const twinkle = this.isStill ? 1 : 0.86 + 0.14 * Math.sin(this.elapsed * 1.7 + index * 2.1);
    it.lamp
      ?.setPosition(spot.x + LAMP.x * spot.size * it.swell, spot.y + LAMP.y * spot.size * it.swell)
      .setDisplaySize(LAMP.size, LAMP.size)
      .setAlpha(clamp01(it.swell) * twinkle);
  }
}

/** From 0 to 1, but in between a little more than 1. */
function bounceIn(share: number): number {
  const t = clamp01(share);
  return 1 + 2.4 * (t - 1) ** 3 + 1.4 * (t - 1) ** 2;
}

function placeOn(star: Point, orbit: number, angle: number): Point {
  return { x: star.x + Math.cos(angle) * orbit, y: star.y + Math.sin(angle) * orbit * STAR_MAP.orbitTilt };
}

/** An orbit is brightest right behind its planet and fades out, like a wake. */
function drawOrbit(
  lines: Phaser.GameObjects.Graphics,
  star: Point,
  { orbit, angle }: Pick<MapSpot, 'orbit' | 'angle'>,
  color: number,
  strength: number,
  share: number,
): void {
  const at = (step: number): Point => placeOn(star, orbit, angle - (step / STEPS) * Math.PI * 2);
  let from = at(0);
  for (let step = 0; step < STEPS * share; step++) {
    const to = at(step + 1);
    lines.lineStyle(1.25, color, strength * (0.22 + 0.78 * Math.exp((-3.4 * step) / STEPS)));
    lines.lineBetween(from.x, from.y, to.x, to.y);
    from = to;
  }
}
