import Phaser from 'phaser';
import { MESSAGES } from '../data/story';
import { clamp01, ramp } from '../logic/ease';
import type { Point } from '../logic/lens';
import { routeOf, seenBesideNames, type Way } from '../logic/route';
import type { SystemSpot } from '../logic/starMapLayout';
import { createGlow } from '../art/glow';
import { MAP_DEPTHS } from './systemView';

const GOLD = 0xffd08a;
/** From wide and faint to thin and clear. Together they look like a thread that glows. */
const THREADS = [[9, 0.035], [4.6, 0.08], [1.5, 0.62]] as const;
/** The way to the next stop is only dots. This is the room between two of them. */
const DOTS_EVERY = 13;
/** How long the light needs to the next stop, and when it starts. In seconds. */
const FLIES = { after: 0.8, seconds: 1.9 };
/** Now and then, a glint runs along the whole way, so you see in which direction it goes. In pixels and seconds. */
const GLINT = { speed: 430, rest: 2.6, tail: 120 };

/** A point on the line, how far it is from the start, and how clearly it can be seen. */
interface Bead extends Point {
  far: number;
  seen: number;
}

/**
 * The way that Lima took, as one thread of light that winds around the map. The part behind
 * you is a line, and the part ahead is only dots. When one of her machines works again, a
 * small light flies on.
 */
export class Trail {
  private readonly lines: Phaser.GameObjects.Graphics;
  private readonly running: Phaser.GameObjects.Graphics;
  private readonly light: Phaser.GameObjects.Image;
  private readonly ways: readonly (readonly Bead[])[];
  /** Everything behind you, one point after the other. */
  private readonly behind: readonly Bead[];
  private age = 0;
  private wasDrawn = false;

  /**
   * @param spot where her last signal comes from
   * @param signalWidth how wide her nine lights are drawn there
   * @param done how many stops are behind you, from the first one on
   * @param isNew true if the last of them was finished just now
   */
  constructor(
    scene: Phaser.Scene,
    systems: readonly SystemSpot[],
    spot: Point,
    signalWidth: number,
    private readonly done: number,
    private readonly isNew: boolean,
    private readonly isStill: () => boolean,
  ) {
    const planets = systems.flatMap((system) => system.planets);
    const route = routeOf(systems, MESSAGES.map(({ planetId }) => planetId), spot, signalWidth);
    this.ways = withDistance(route, (point) => seenBesideNames(point, planets));
    this.behind = this.ways.slice(0, Math.max(0, done - 1)).flat();
    this.lines = scene.add.graphics().setDepth(MAP_DEPTHS.trail);
    this.running = scene.add.graphics().setDepth(MAP_DEPTHS.trail + 0.01).setBlendMode(Phaser.BlendModes.ADD);
    this.light = scene.add
      .existing(createGlow(scene, GOLD))
      .setDisplaySize(54, 54)
      .setVisible(false)
      .setDepth(MAP_DEPTHS.front);
    this.drawLine();
  }

  update(seconds: number): void {
    this.age += seconds;
    if (this.isStill() && this.wasDrawn) return;
    this.wasDrawn = true;
    const share = this.isStill() || !this.isNew ? 1 : ramp(this.age, FLIES.after, FLIES.after + FLIES.seconds);
    const isFlying = share > 0 && share < 1;
    const ahead = this.done > 0 ? this.ways[this.done - 1] : undefined;
    this.light.setVisible(isFlying && ahead !== undefined);
    this.running.clear();
    if (ahead) {
      if (isFlying) this.light.setPosition(...at(ahead, share));
      this.drawDots(ahead, share);
    }
    if (!this.isStill()) this.drawGlint();
  }

  private drawLine(): void {
    const { lines, behind } = this;
    for (const [width, solid] of THREADS) {
      for (let i = 1; i < behind.length; i++) {
        const [from, to] = [behind[i - 1], behind[i]];
        if (to.seen > 0) lines.lineStyle(width, GOLD, solid * to.seen).lineBetween(from.x, from.y, to.x, to.y);
      }
    }
  }

  private drawDots(way: readonly Bead[], share: number): void {
    const long = way[way.length - 1].far - way[0].far;
    const count = Math.max(3, Math.round(long / DOTS_EVERY));
    for (let i = 1; i < count; i++) {
      if (i / count > share) return;
      const [x, y, seen] = at(way, i / count);
      // A wave of light runs along the dots, so you see which way to go.
      const wave = this.isStill() ? 0.5 : 0.5 + 0.5 * Math.cos(this.age * 3.4 - i * 0.72);
      this.running.fillStyle(GOLD, (0.45 + 0.5 * wave) * seen).fillCircle(x, y, 1.4 + 0.9 * wave);
    }
  }

  /** A short, bright piece of the thread that runs from the first stop to the last one. */
  private drawGlint(): void {
    const { behind, running } = this;
    const long = behind.at(-1)?.far ?? 0;
    if (long === 0) return;
    const head = (this.age % (long / GLINT.speed + GLINT.rest)) * GLINT.speed;
    for (let i = 1; i < behind.length; i++) {
      const [from, to] = [behind[i - 1], behind[i]];
      const back = (head - to.far) / GLINT.tail;
      if (back < 0 || back > 1 || to.seen === 0) continue;
      running.lineStyle(2.4, 0xfff0cf, (1 - back) ** 2 * to.seen).lineBetween(from.x, from.y, to.x, to.y);
    }
  }
}

function withDistance(ways: readonly Way[], seenAt: (point: Point) => number): Bead[][] {
  let far = 0;
  let before: Point | undefined;
  return ways.map((way) =>
    way.map((point) => {
      if (before) far += Math.hypot(point.x - before.x, point.y - before.y);
      before = point;
      return { ...point, far, seen: seenAt(point) };
    }),
  );
}

/** A place on a way. 0 is its beginning, and 1 its end. Every step is equally long. */
function at(way: readonly Bead[], share: number): [x: number, y: number, seen: number] {
  const [first, last] = [way[0], way[way.length - 1]];
  const far = first.far + (last.far - first.far) * share;
  const index = Math.max(1, way.findIndex((bead) => bead.far >= far));
  const [from, to] = [way[index - 1], way[index]];
  const part = clamp01((far - from.far) / (to.far - from.far || 1));
  return [from.x + (to.x - from.x) * part, from.y + (to.y - from.y) * part, from.seen + (to.seen - from.seen) * part];
}
