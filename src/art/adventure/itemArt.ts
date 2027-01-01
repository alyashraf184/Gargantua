import type Phaser from 'phaser';
import type { ItemLook, MissionStep } from '../../data/adventure';
import { clamp01, ramp } from '../../logic/ease';
import { heightOf, type MissionRun } from '../../logic/adventure/missionRun';
import type { Point } from '../field';
import { createGlow } from '../glow';
import { DEPTH, glowDepth, type ArtKit, type Living, type Moment } from '../kit';
import { METAL, rod } from '../props';
import { BACKPACK } from './backpack';
import { Figure } from './figure';
import { addBell, addBlade, addCoolingCell, addCup, addFoil, addHorn, addLamp, addMirror, addPowerCell } from './items';
import { LAMP } from './machines';

export const ITEMS: Readonly<Record<ItemLook, { add: (kit: ArtKit) => Figure; glow: number }>> = {
  'power-cell': { add: addPowerCell, glow: LAMP },
  mirror: { add: addMirror, glow: 0xffd27a },
  'cooling-cell': { add: addCoolingCell, glow: 0x9be4ff },
  blade: { add: addBlade, glow: 0xffd8a0 },
  lamp: { add: addLamp, glow: 0xffdf96 },
  foil: { add: addFoil, glow: 0xffcf78 },
  bell: { add: addBell, glow: 0xffe08c },
  horn: { add: addHorn, glow: 0xffc86a },
  cup: { add: addCup, glow: 0xffd8a0 },
};

/** Things float this high above their spot. */
const FLOATS = 40;
/** From the boots to the middle of a bell that touches the helmet. */
const HELMET = 80;
const POST = { width: 70, height: 150, foot: 144 };
/** In the last seconds before everything has melted, it is hard not to notice. */
const MELTS_SOON = 15;
/** A mirror that nobody has turned yet looks at the ground. */
const LOOKS_AWAY = 1.1;
/** Seconds between two points of the trail, so that it is as long on a fast screen as on a slow one. */
const TRAIL_STEP = 0.016;
/** What you find flies into the backpack: first a small jump, and then quickly in. */
const PACKS = { seconds: 0.62, jump: 26, waits: 0.3, fadesSeconds: 0.25 };
/** So far you can turn a mirror before it finds the light on its own. */
const TURNED_BY_HAND = 0.8;
/** The light from a mirror goes far beyond the picture. */
const BEAM = { length: 2400, color: 0xffe6a8 };

type Spot = readonly [x: number, y: number];
type CollectStep = MissionStep & { do: 'collect' };

/** A thing to find. What it looks like depends on how it wants to be found. */
interface Item {
  index: number;
  figure: Figure;
  glow: Phaser.GameObjects.Image;
  /** What holds it up, if it stays where it is. */
  post: Figure | undefined;
  beam: Phaser.GameObjects.Rectangle[];
  /** Seconds since somebody turned it or rang it. */
  since: number;
  /** How far a mirror is turned to the light, from 0 to 1. Undefined before the first picture. */
  turned: number | undefined;
  /** Where it floated in the last picture, if it did. */
  last: Point | undefined;
  /** Seconds since somebody took it. */
  packedFor: number;
}

/** All things to find in one step of a mission. */
export class ItemArt implements Living {
  private readonly items: readonly Item[];

  constructor(
    private readonly kit: ArtKit,
    private readonly run: MissionRun,
    private readonly step: CollectStep,
    /** Which step it is, counted from 0. */
    private readonly number: number,
  ) {
    const { scene, stage } = kit;
    const { add, glow } = ITEMS[step.look];
    const { way } = step;
    this.items = step.spots.map((_, index) => ({
      index,
      post: this.staysThere ? addPost(kit, way?.is === 'hanging') : undefined,
      figure: add(kit),
      glow: stage.addPainted(createGlow(scene, glow).setDisplaySize(130, 130), glowDepth(kit, DEPTH.targets + 1)),
      beam: way?.is === 'turned' ? addBeam(kit) : [],
      since: Infinity,
      turned: undefined,
      last: undefined,
      packedFor: Infinity,
    }));
  }

  update(moment: Moment): void {
    const { run, number, step } = this;
    const isNow = run.done === number;
    for (const item of this.items) {
      const isFound = run.done > number || (isNow && run.collected.has(item.index));
      const { x, y } = run.placeOf(item.index, step);
      if (this.staysThere) this.drawStanding(item, x, y, isFound, moment);
      else if (!this.drawPacking(item, isFound, moment)) {
        this.drawFloating(item, x, y, isNow && !isFound && this.isWanted(item.index), moment);
      }
    }
  }

  /** Bells and mirrors are not picked up. They stay where they are, and show that somebody was there. */
  private get staysThere(): boolean {
    const is = this.step.way?.is;
    return is === 'turned' || is === 'hanging';
  }

  private isWanted(index: number): boolean {
    return this.run.wanted.some((it) => it.index === index);
  }

  /** Somebody has just taken it. @returns true while it is on its way into the backpack */
  private drawPacking(item: Item, isFound: boolean, { seconds, explorer }: Moment): boolean {
    const { figure, glow, last } = item;
    if (isFound && last) {
      if (item.packedFor === Infinity) item.packedFor = 0;
      item.packedFor += seconds;
    } else item.packedFor = Infinity;
    const isStill = this.kit.isStill();
    const t = item.packedFor / (isStill ? PACKS.fadesSeconds : PACKS.seconds);
    if (!last || !isFound || t >= 1) {
      if (isFound) item.last = undefined;
      return false;
    }
    const way = isStill ? 0 : ramp(t, PACKS.waits, 1) ** 1.4;
    const { x, y, facing = 1 } = explorer;
    const pack = { x: x - facing * BACKPACK.x, y: y - BACKPACK.y };
    const jump = isStill ? 0 : PACKS.jump * ramp(t, 0, PACKS.waits);
    const spot = { x: last.x + (pack.x - last.x) * way, y: (last.y - jump) + (pack.y - last.y + jump) * way };
    const size = (1 + 0.25 * ramp(t, 0, PACKS.waits)) * (1 - 0.78 * way);
    figure.place({ ...spot, turn: way * 3 * facing, scaleX: size, scaleY: size, alpha: isStill ? 1 - t : 1 });
    glow.setVisible(true).setPosition(spot.x, spot.y).setAlpha(0.75 * (1 - way * 0.6));
    return true;
  }

  private drawStanding(item: Item, x: number, y: number, isFound: boolean, { seconds, time, hands }: Moment): void {
    const { index, figure, post, glow, beam } = item;
    // Only something that happens now swings. What was done on an earlier visit hangs still.
    if (isFound && item.since === Infinity) item.since = this.run.time > 0.5 ? 0 : 99;
    item.since += seconds;
    const { since } = item;
    const isStill = this.kit.isStill();
    const { way } = this.step;
    const isBell = way?.is === 'hanging';
    const height = isBell ? way.height + HELMET : 62;
    post?.place({ x, y });
    const swings = isBell && isFound && !isStill ? Math.sin(since * 9) * 0.5 * Math.exp(-since * 0.7) : 0;
    const isInHands = hands?.does === 'pull' && hands.item === index && this.run.step === this.step;
    const wish = isFound ? 1 : isInHands ? hands.progress * TURNED_BY_HAND : 0;
    item.turned ??= wish;
    item.turned += (wish - item.turned) * (isStill ? 1 : 1 - Math.exp(-11 * seconds));
    // The light only comes once it is turned all the way.
    const turned = isFound ? clamp01((item.turned - TURNED_BY_HAND) / (1 - TURNED_BY_HAND)) : 0;
    const turn = isBell ? swings : LOOKS_AWAY * (1 - item.turned) - 0.35 * item.turned;
    figure.place({ x, y: y - height, turn });
    const breath = isStill ? 0.3 : 0.26 + 0.08 * Math.sin(time * 2 + index);
    glow.setVisible(true).setPosition(x, y - height).setAlpha(isFound ? 0.75 : breath);
    for (const [i, ray] of beam.entries()) {
      ray.setVisible(turned > 0).setPosition(x, y - height).setScale(turned, 1);
      ray.setAlpha((isStill ? 0.8 : 0.72 + 0.12 * Math.sin(time * 1.7 + i)) * turned * [0.12, 0.2, 0.5][i]);
    }
  }

  private drawFloating(item: Item, x: number, y: number, isThere: boolean, { time, explorer }: Moment): void {
    const { index, figure, glow } = item;
    const { way } = this.step;
    const { meltsIn = Infinity } = this.run;
    const seen =
      way?.is === 'hidden' ? clamp01((way.seenFrom - Math.hypot(x - explorer.x, y - explorer.y)) / 50) : 1;
    item.last = isThere ? { x, y: y - FLOATS } : undefined;
    if (!isThere || seen === 0) {
      glow.setVisible(false);
      figure.hide();
      return;
    }
    const isStill = this.kit.isStill();
    const bob = isStill ? 0 : Math.sin(time * 2 + index * 2) * 5;
    const shine = isStill ? 0.5 : 0.45 + 0.15 * Math.sin(time * 3 + index);
    // Soon there will be nothing left of it. It blinks slowly, and never in a flash.
    const blink = meltsIn < MELTS_SOON && !isStill ? 0.7 + 0.3 * Math.sin(time * 6) : 1;
    const isFolded = way?.is === 'folded';
    const spins = (way?.is === 'blown' || way?.is === 'circling') && !isStill ? this.run.time * 2.2 : 0;
    const size = isFolded ? 0.6 + (isStill ? 0 : 0.04 * Math.sin(time * 3)) : 1;
    figure.place({
      x,
      y: y - FLOATS + bob,
      turn: isFolded ? 0.8 : spins,
      scaleX: isFolded ? size * 0.55 : size,
      scaleY: size,
      alpha: seen * blink,
    });
    glow.setVisible(true).setPosition(x, y - FLOATS + bob).setAlpha(shine * seen);
  }
}

/** A small light that swims ahead and waits. It knows where the next thing is. */
export class GuideArt implements Living {
  private readonly lights: Phaser.GameObjects.Image[];
  private readonly trail: Point[] = [];
  private sinceStep = 0;
  private spot: Point | undefined;

  constructor(
    private readonly kit: ArtKit,
    private readonly run: MissionRun,
  ) {
    const { scene, stage } = kit;
    const sizes = [96, 34, 26, 20, 15, 11];
    this.lights = sizes.map((size, i) =>
      stage
        .addPainted(createGlow(scene, i === 1 ? 0xffffff : 0x9ff5e6).setDisplaySize(size, size), glowDepth(kit, DEPTH.targets + 3))
        .setVisible(false),
    );
  }

  update({ seconds, time, explorer }: Moment): void {
    const [next] = this.run.way?.is === 'guided' ? this.run.wanted : [];
    if (!next) {
      for (const light of this.lights) light.setVisible(false);
      this.spot = undefined;
      return;
    }
    const goal = this.run.placeOf(next.index);
    const wish = this.leadTo({ x: goal.x, y: goal.y - 70 }, explorer);
    this.spot ??= { x: explorer.x + 60, y: explorer.y - 90 };
    // It is quick when it is far behind, and slow when it has arrived.
    const share = this.kit.isStill() ? 1 : 1 - Math.exp(-seconds * 2.2);
    this.spot.x += (wish.x - this.spot.x) * share;
    this.spot.y += (wish.y - this.spot.y) * share;
    const wiggle = this.kit.isStill() ? 0 : Math.sin(time * 5) * 7;
    const head = { x: this.spot.x, y: this.spot.y + wiggle };
    this.sinceStep += seconds;
    if (this.sinceStep >= TRAIL_STEP || this.trail.length === 0) {
      this.sinceStep = 0;
      this.trail.unshift(head);
    } else {
      this.trail[0] = head;
    }
    this.trail.length = Math.min(this.trail.length, 40);
    for (const [i, light] of this.lights.entries()) {
      const { x, y } = this.trail[Math.min(this.trail.length - 1, Math.max(0, i - 1) * 7)];
      light.setVisible(true).setPosition(x, y).setAlpha(i === 0 ? 0.55 : 1 - i * 0.13);
    }
  }

  /** Never so far ahead that it leaves the picture, and never inside the ground. */
  private leadTo(goal: Point, explorer: Point): Point {
    const way = { x: goal.x - explorer.x, y: goal.y - explorer.y };
    const far = Math.hypot(way.x, way.y);
    const ahead = Math.min(1, 270 / Math.max(1, far));
    const x = explorer.x + way.x * ahead;
    const y = explorer.y - 40 + way.y * ahead;
    return { x, y: Math.min(y, heightOf({ x }, this.kit.terrain) - 60) };
  }
}

/** A thin pole. A bell hangs from an arm at its top, and a mirror sits right on it. */
function addPost(kit: ArtKit, hasArm: boolean): Figure {
  const { width, height, foot } = POST;
  const middle = width / 2;
  const top = hasArm ? 6 : foot - 60;
  const lines = new Path2D();
  const pole = hasArm ? middle + 26 : middle;
  lines.moveTo(pole, foot);
  lines.lineTo(pole, top);
  if (hasArm) lines.lineTo(middle - 6, top);
  lines.moveTo(pole - 9, foot);
  lines.lineTo(pole + 9, foot);
  return new Figure(kit, {
    width,
    height,
    pivot: { x: middle, y: foot },
    depth: DEPTH.targets,
    outline: lines,
    draw: (context) => {
      const line = ([x1, y1]: Spot, [x2, y2]: Spot, thickness: number): void =>
        rod(context, { x: x1, y: y1 }, { x: x2, y: y2 }, thickness, METAL.shade);
      if (hasArm) {
        line([pole, foot], [pole, top], 5);
        line([pole + 2, top], [middle - 6, top], 5);
        line([pole, top + 22], [pole - 18, top], 3);
      } else {
        line([pole, foot], [pole, top], 5);
      }
      line([pole - 9, foot], [pole + 9, foot], 4);
    },
  });
}

/** Three thin strips of light on top of each other: soft at the edges, and bright in the middle. */
function addBeam({ scene, stage }: ArtKit): Phaser.GameObjects.Rectangle[] {
  return [26, 12, 3].map((width) => {
    const ray = scene.add.rectangle(0, 0, BEAM.length, width, BEAM.color).setOrigin(0, 0.5).setBlendMode('ADD');
    // Up and to the right, toward the telescope.
    ray.setRotation(-0.35).setVisible(false);
    return stage.addPainted(ray, DEPTH.targets - 1);
  });
}
