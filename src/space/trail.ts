import type Phaser from 'phaser';
import { MESSAGES } from '../data/story';
import { ramp } from '../logic/ease';
import type { Point } from '../logic/lens';
import type { SystemSpot } from '../logic/starMapLayout';
import { createGlow } from '../art/glow';
import { MAP_DEPTHS } from './systemView';

const GOLD = 0xffd08a;
/** How far a way bends to the side, compared with its length. */
const BEND = 0.16;
/** But never by more than this, or it would leave the picture. */
const MOST_BEND = 62;
const STEPS = 60;
/** The way to the next stop is only dots. This is the room between two of them. */
const DOTS_EVERY = 13;
/** How long the light needs to the next stop, and when it starts. In seconds. */
const FLIES = { after: 0.8, seconds: 1.7 };

/**
 * The way that Mira took, as a trail of light. The part behind you is a line, and the
 * part ahead is only dots. When one of her machines works again, a small light flies on.
 */
export class Trail {
  private readonly lines: Phaser.GameObjects.Graphics;
  private readonly light: Phaser.GameObjects.Image;
  private readonly stops: readonly Point[];
  private age = 0;
  private wasDrawn = false;

  /**
   * @param spot where her last signal comes from
   * @param done how many stops are behind you, from the first one on
   * @param isNew true if the last of them was finished just now
   */
  constructor(
    scene: Phaser.Scene,
    systems: readonly SystemSpot[],
    spot: Point,
    private readonly done: number,
    private readonly isNew: boolean,
    private readonly isStill: () => boolean,
  ) {
    const planets = systems.flatMap((system) => system.planets);
    const placeOf = (id: string): Point => planets.find(({ planet }) => planet.id === id) ?? spot;
    this.stops = [...MESSAGES.map(({ planetId }) => placeOf(planetId)), spot];
    this.lines = scene.add.graphics().setDepth(MAP_DEPTHS.trail);
    this.light = scene.add
      .existing(createGlow(scene, GOLD))
      .setDisplaySize(54, 54)
      .setVisible(false)
      .setDepth(MAP_DEPTHS.front);
    this.draw(isNew ? 0 : 1);
  }

  update(seconds: number): void {
    this.age += seconds;
    if (this.isStill() && this.wasDrawn) return;
    this.wasDrawn = true;
    const share = this.isStill() || !this.isNew ? 1 : ramp(this.age, FLIES.after, FLIES.after + FLIES.seconds);
    const isFlying = share > 0 && share < 1;
    this.light.setVisible(isFlying);
    if (isFlying) {
      const { x, y } = this.on(this.done - 1, share);
      this.light.setPosition(x, y);
    }
    this.draw(share);
  }

  /** @param share how much of the way to the next stop is already there */
  private draw(share: number): void {
    const { lines, done } = this;
    lines.clear();
    for (let way = 0; way < done - 1; way++) this.drawLine(way);
    if (done > 0 && done < this.stops.length) this.drawDots(done - 1, share);
  }

  private drawLine(way: number): void {
    for (const [width, solid] of [[5, 0.09], [1.6, 0.55]] as const) {
      this.lines.lineStyle(width, GOLD, solid).beginPath();
      for (let step = 0; step <= STEPS; step++) {
        const { x, y } = this.on(way, step / STEPS);
        if (step === 0) this.lines.moveTo(x, y);
        else this.lines.lineTo(x, y);
      }
      this.lines.strokePath();
    }
  }

  private drawDots(way: number, share: number): void {
    const [from, to] = [this.stops[way], this.stops[way + 1]];
    const count = Math.max(3, Math.round(Math.hypot(to.x - from.x, to.y - from.y) / DOTS_EVERY));
    for (let i = 1; i < count; i++) {
      if (i / count > share) return;
      const { x, y } = this.on(way, i / count);
      // A wave of light runs along the dots, so you see which way to go.
      const wave = this.isStill() ? 0.5 : 0.5 + 0.5 * Math.cos(this.age * 3.4 - i * 0.72);
      this.lines.fillStyle(GOLD, 0.5 + 0.5 * wave).fillCircle(x, y, 1.5 + 0.9 * wave);
    }
  }

  /** A point on the way from one stop to the next. 0 is its beginning, and 1 its end. */
  private on(way: number, share: number): Point {
    const [from, to] = [this.stops[way], this.stops[way + 1]];
    // It always bends upward, so that names below the planets stay readable.
    const side = to.x >= from.x ? 1 : -1;
    const length = Math.hypot(to.x - from.x, to.y - from.y);
    const bend = 4 * share * (1 - share) * Math.min(BEND, MOST_BEND / length) * side;
    return {
      x: from.x + (to.x - from.x) * share + (to.y - from.y) * bend,
      y: from.y + (to.y - from.y) * share - (to.x - from.x) * bend,
    };
  }
}
