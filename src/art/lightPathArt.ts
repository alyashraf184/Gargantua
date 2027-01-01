import type Phaser from 'phaser';
import { GLIDE } from '../config/tuning';
import { spotOn, type Curve } from '../logic/lightCurves';
import type { LightRides } from '../logic/lightRides';
import { canSee } from '../view';
import { createGlow } from './glow';
import { DEPTH, type ArtKit, type Living, type Moment } from './kit';
import { Random } from './random';
import { keepBright } from './selfLit';

/** Gold is the color of the MEASURED tag, so it is the color of these paths, too. */
const GOLD = '#ffd27a';
const GLOW = 0xffd27a;
const MARGIN = 44;
/** The line itself, from its widest glow to its bright core: thickness and strength. */
const LINE = [[24, 0.05], [14, 0.1], [7, 0.3], [2.8, 1]] as const;
/** Telescopes do not see lines. They see many single dots, and none of them is quite exact. */
const DOTS = { every: 21, off: 7, bar: [6, 13] } as const;
/** Small lights run along every path, so you can see where it goes. */
const RUNNERS_EVERY = 240;
/** In the dream, there is only a shimmer. This is the room between two of its lights. */
const SHIMMER = { every: 40, size: [9, 19], strength: 0.62, seenFrom: 640 } as const;
const SPARKS = 16;
const SPARK_SECONDS = 0.9;

interface Path {
  curve: Curve;
  middle: { x: number; reach: number };
  images: Phaser.GameObjects.Image[];
  runners: Phaser.GameObjects.Image[];
  shimmers: { image: Phaser.GameObjects.Image; x: number; y: number; phase: number }[];
  /** Only an orbit has a planet on it. */
  planet?: Phaser.GameObjects.Image;
}

/** The golden paths: bright curves in Reality View, and hardly more than a shimmer in the dream. */
export class LightPathArt implements Living {
  private readonly paths: readonly Path[];
  private readonly halo: Phaser.GameObjects.Image;
  private readonly sparks: { image: Phaser.GameObjects.Image; age: number; drift: number }[];
  private nextSpark = 0;
  private sinceSpark = 0;

  constructor(
    private readonly kit: ArtKit,
    private readonly rides: LightRides,
  ) {
    const random = new Random(`${kit.planet.id} golden paths`);
    this.paths = rides.curves.map((curve) => this.add(curve, random));
    const glow = (depth: number): Phaser.GameObjects.Image =>
      keepBright(kit.stage.addHonest(createGlow(kit.scene, GLOW).setVisible(false), depth));
    this.halo = glow(DEPTH.explorer - 1).setDisplaySize(190, 120);
    this.sparks = Array.from({ length: SPARKS }, () => ({ image: glow(DEPTH.explorer - 1), age: Infinity, drift: 0 }));
  }

  update(moment: Moment): void {
    const isStill = this.kit.isStill();
    for (const path of this.paths) this.show(path, moment, isStill);
    this.followRider(moment, isStill);
  }

  private show({ curve, middle, images, runners, shimmers, planet }: Path, moment: Moment, isStill: boolean): void {
    const { time, explorer } = moment;
    const isInView = canSee(moment, middle.x, middle.reach);
    for (const it of [...images, ...runners, ...(planet ? [planet] : [])]) it.setVisible(isInView);
    for (const { image } of shimmers) image.setVisible(isInView);
    if (!isInView) return;
    const run = isStill ? 0 : time * GLIDE.speed;
    runners.forEach((image, i) => {
      const distance = (i * RUNNERS_EVERY + run) % curve.length;
      const { x, y } = spotOn(curve, distance);
      const atEnd = curve.isLoop ? 1 : Math.min(1, distance / 60, (curve.length - distance) / 60);
      image.setPosition(x, y).setAlpha(0.75 * atEnd);
    });
    if (planet) {
      const { x, y } = spotOn(curve, run + curve.length * 0.4);
      planet.setPosition(x, y);
    }
    for (const { image, x, y, phase } of shimmers) {
      const away = Math.hypot(x - explorer.x, y - explorer.y);
      const closeness = Math.max(0, 1 - away / SHIMMER.seenFrom);
      const twinkle = isStill ? 0.4 : Math.max(0, Math.sin(time * 1.25 + phase)) ** 3;
      image.setAlpha(SHIMMER.strength * twinkle * (0.25 + 0.75 * closeness));
    }
  }

  /** The path is brightest right below you, and small lights stay behind. */
  private followRider({ seconds }: Moment, isStill: boolean): void {
    const { place } = this.rides;
    this.halo.setVisible(place !== undefined);
    if (place) {
      const { x, y } = spotOn(place.curve, place.distance);
      this.halo.setPosition(x, y).setAlpha(0.42);
      this.sinceSpark += seconds * Math.abs(place.speed);
      if (this.sinceSpark > 15 && !isStill) {
        this.sinceSpark = 0;
        const spark = this.sparks[this.nextSpark];
        this.nextSpark = (this.nextSpark + 1) % this.sparks.length;
        spark.image.setPosition(x + (Math.random() - 0.5) * 18, y + 2);
        spark.age = 0;
        spark.drift = 14 + Math.random() * 30;
      }
    }
    for (const spark of this.sparks) {
      spark.age += seconds;
      const left = 1 - spark.age / SPARK_SECONDS;
      spark.image.setVisible(left > 0);
      if (left <= 0) continue;
      spark.image.y += spark.drift * seconds;
      spark.image.setAlpha(left * 0.8).setDisplaySize(6 + 12 * left, 6 + 12 * left);
    }
  }

  private add(curve: Curve, random: Random): Path {
    const { scene, stage, pictures } = this.kit;
    const xs = curve.points.map(({ x }) => x);
    const ys = curve.points.map(({ y }) => y);
    const area = { x: Math.min(...xs) - MARGIN, y: Math.min(...ys) - MARGIN, width: 0, height: 0 };
    area.width = Math.max(...xs) + MARGIN - area.x;
    area.height = Math.max(...ys) + MARGIN - area.y;
    const picture = pictures.paint(area.width, area.height, (context) => {
      context.translate(-area.x, -area.y);
      paintCurve(context, curve, random);
    });
    const count = Math.max(1, Math.round(curve.length / RUNNERS_EVERY));
    const steps = Math.floor(curve.length / SHIMMER.every);
    return {
      curve,
      middle: { x: area.x + area.width / 2, reach: area.width / 2 },
      images: [keepBright(stage.addHonest(scene.add.image(area.x, area.y, picture).setOrigin(0), DEPTH.targets + 4))],
      runners: Array.from({ length: count }, () =>
        keepBright(stage.addHonest(createGlow(scene, 0xffe9b8).setDisplaySize(30, 30), DEPTH.targets + 5)),
      ),
      shimmers: Array.from({ length: steps }, (_, i) => {
        const { x, y } = spotOn(curve, (i + 0.5) * SHIMMER.every);
        const size = random.between(...SHIMMER.size);
        const spot = { x: x + random.between(-7, 7), y: y + random.between(-9, 9), phase: random.between(0, 6.28) };
        const image = stage.addPainted(createGlow(scene, 0xffe2a0).setDisplaySize(size, size).setPosition(spot.x, spot.y), DEPTH.air);
        return { image: keepBright(image), ...spot };
      }),
      ...(curve.isLoop && { planet: this.addPlanet() }),
    };
  }

  /** The real one needs 6.1 days for one round. */
  private addPlanet(): Phaser.GameObjects.Image {
    const { scene, stage, pictures } = this.kit;
    const picture = pictures.paint(26, 26, (context) => {
      const light = context.createRadialGradient(9, 9, 1, 13, 13, 12);
      for (const [at, color] of [[0, '#ffd9a8'], [0.45, '#d9693f'], [0.8, '#6d3140'], [1, '#2f1a38']] as const) {
        light.addColorStop(at, color);
      }
      context.fillStyle = light;
      context.beginPath();
      context.arc(13, 13, 10.5, 0, Math.PI * 2);
      context.fill();
      context.lineWidth = 1.4;
      context.strokeStyle = GOLD;
      context.stroke();
    });
    return keepBright(stage.addHonest(scene.add.image(0, 0, picture), DEPTH.targets + 6));
  }
}

function paintCurve(context: CanvasRenderingContext2D, curve: Curve, random: Random): void {
  const { points, length, isLoop, path } = curve;
  context.lineCap = 'round';
  context.lineJoin = 'round';
  if (!isLoop) {
    // The quiet light of the star, to compare with.
    context.save();
    context.setLineDash([2, 9]);
    context.globalAlpha = 0.34;
    context.lineWidth = 1.4;
    context.strokeStyle = GOLD;
    context.beginPath();
    context.moveTo(path.x, path.y);
    context.lineTo(path.x + path.width, path.y);
    context.stroke();
    context.restore();
  }
  for (let distance = DOTS.every / 2; distance < length; distance += DOTS.every) {
    const { x, y, dx, dy } = spotOn(curve, distance);
    // Off to the side of the curve, mostly a little and sometimes more.
    const off = (random.between(-1, 1) + random.between(-1, 1)) * DOTS.off;
    const [dotX, dotY] = [x - dy * off, y + dx * off];
    const bar = random.between(...DOTS.bar);
    context.globalAlpha = 0.34;
    context.lineWidth = 1.2;
    context.strokeStyle = '#f8f1e7';
    context.beginPath();
    context.moveTo(dotX, dotY - bar);
    context.lineTo(dotX, dotY + bar);
    context.stroke();
    context.globalAlpha = 0.8;
    context.fillStyle = '#f8f1e7';
    context.beginPath();
    context.arc(dotX, dotY, 1.9, 0, Math.PI * 2);
    context.fill();
  }
  const line = new Path2D();
  for (const { x, y } of points) line.lineTo(x, y);
  if (isLoop) line.closePath();
  context.strokeStyle = GOLD;
  for (const [thickness, solid] of LINE) {
    context.globalAlpha = solid;
    context.lineWidth = thickness;
    context.stroke(line);
  }
  context.globalAlpha = 1;
  if (isLoop) return;
  // A small station at both ends.
  for (const { x, y } of [points[0], points[points.length - 1]]) {
    context.fillStyle = '#171130';
    context.lineWidth = 2.6;
    context.beginPath();
    context.arc(x, y, 7.5, 0, Math.PI * 2);
    context.fill();
    context.stroke();
    context.fillStyle = GOLD;
    context.beginPath();
    context.arc(x, y, 3, 0, Math.PI * 2);
    context.fill();
  }
}
