import type Phaser from 'phaser';
import { drawAstronaut, type AstronautColors, type Pose } from '../../art/astronaut';
import { CABIN, CLOCK, drawCabin, drawOnShelf, GARLAND, ON_SHELF_SCALE, SHELF_PLACES } from '../../art/camp/cabin';
import { KEEPSAKE_SIZE } from '../../art/camp/keepsakes';
import { limaSuit } from '../../art/camp/limaSuit';
import { CUSHIONS, drawCup, SPOUT } from '../../art/camp/teaThings';
import { createGlow } from '../../art/glow';
import { Pictures } from '../../art/pictures';
import { scarfInWind } from '../../art/scarfWave';
import type { Keepsake } from '../../data/camps';
import { between, clamp01, ramp } from '../../logic/ease';
import type { Point } from '../../logic/lens';

/** The figures are painted four times as large as at a camp, so that they stay sharp. */
const DETAIL = 4;
const FIGURE = { width: 110, height: 100, feetX: 55, feetY: 92 };
const CUSHION_LIFT = 5;
/** Where you come in, and where you stop. */
const DOOR = -70;
const BESIDE = CABIN.width / 2 - CABIN.seat * CABIN.scale - 108;
const YOUR_SEAT = CABIN.width / 2 - CABIN.seat * CABIN.scale;
const HER_SEAT = CABIN.width / 2 + CABIN.seat * CABIN.scale;
/** One walking cycle, in pixels. */
const CYCLE = 190;
const FLIGHT = { seconds: 1.05, bow: 90 };
/** So large that the frame of the window is out of the picture. */
const THROUGH = 4.4;
const STEAM = { puffs: 6, seconds: 3.6, rise: 120 };

interface Figure {
  texture: Phaser.Textures.CanvasTexture;
  image: Phaser.GameObjects.Image;
  pose: Pose;
  facing: -1 | 1;
}

/**
 * The room of Lima, with both of you in it. Behind its round window is the sky that the
 * scene has drawn anyway.
 */
export class CabinView {
  private readonly room: Phaser.GameObjects.Container;
  private readonly pictures: Pictures;
  private readonly you: Figure;
  private readonly lima: Figure;
  private readonly yourCup: Phaser.GameObjects.Image;
  private readonly bulbs: readonly Phaser.GameObjects.Image[];
  private readonly steam: readonly Phaser.GameObjects.Image[];
  private readonly lamp: Phaser.GameObjects.Image;
  private readonly hand: Phaser.GameObjects.Graphics;
  private readonly flying: { image: Phaser.GameObjects.Image; to: Point; age: number; isHat: boolean }[] = [];
  private readonly lit = new Set<number>();
  private hat = false;
  private time = 0;
  /** From 0, at the door, to 1, next to the cushion. */
  private entered = 0;
  /** From 0, standing, to 1, sitting. */
  private seated = 0;

  constructor(
    private readonly scene: Phaser.Scene,
    private readonly suit: AstronautColors,
    private readonly isStill: () => boolean,
  ) {
    const { window, floor, scale } = CABIN;
    this.pictures = new Pictures(scene);
    // Everything hangs on the middle of the window, because that is where the view goes through later.
    this.room = scene.add.container(window.x, window.y);
    this.add(scene.add.image(0, 0, this.pictures.paint(CABIN.width, CABIN.height, drawCabin)).setOrigin(0), 0, 0);
    this.lamp = this.addGlow(0xffb070, CABIN.width / 2, floor - 90, 980, 620);
    this.addGlow(0xffb070, CABIN.width / 2, floor + 4, 640, 130).setAlpha(0.34);
    this.bulbs = GARLAND.map(({ x, y }) => this.addGlow(0xffc766, x, y + 1, 96, 96).setAlpha(0));
    this.hand = scene.add.graphics();
    this.add(this.hand, CLOCK.x, CLOCK.y);
    this.lima = this.addFigure(-1);
    this.you = this.addFigure(1);
    Object.assign(this.lima.pose, { rest: 1, cup: 1 });
    const cup = this.pictures.paint(24 * scale, 24 * scale, (pen) => {
      pen.scale(scale, scale);
      drawCup(pen, 10, 20, CUSHIONS.yours);
    });
    this.yourCup = this.add(scene.add.image(0, 0, cup).setOrigin(10 / 24, 20 / 24), CABIN.width / 2 - 12 * scale, floor - 17 * scale);
    const puff = this.pictures.paintSoft(32, 32, (pen) => {
      const soft = pen.createRadialGradient(16, 16, 0, 16, 16, 16);
      soft.addColorStop(0, 'rgba(255, 240, 222, 0.6)');
      soft.addColorStop(1, 'rgba(255, 240, 222, 0)');
      pen.fillStyle = soft;
      pen.fillRect(0, 0, 32, 32);
    });
    this.steam = Array.from({ length: STEAM.puffs }, () => this.add(scene.add.image(0, 0, puff), 0, 0));
    this.update(0);
  }

  /** Call while anybody is in the room. */
  update(seconds: number): void {
    const isStill = this.isStill();
    this.time += seconds;
    const { time } = this;
    this.lamp.setAlpha(0.3 * (isStill ? 1 : 0.94 + 0.06 * Math.sin(time * 6.1) * Math.sin(time * 2.3)));
    this.bulbs.forEach((bulb, i) => {
      const goal = this.lit.has(i) ? 0.95 : 0;
      bulb.setAlpha(bulb.alpha + (goal - bulb.alpha) * (1 - Math.exp(-5 * seconds)));
    });
    this.letSteamRise(isStill);
    this.moveHand();
    this.moveThings(seconds);
    this.drawYou();
    this.lima.pose.time = time;
    this.place(this.lima, HER_SEAT, CUSHION_LIFT);
    this.paint(this.lima, limaSuit(this.hat));
  }

  /** @param share from 0, at the door, to 1, next to your cushion */
  walkIn(share: number): void {
    this.entered = share;
  }

  /** @param share from 0, standing, to 1, sitting with a cup in your hand */
  sitDown(share: number): void {
    this.seated = share;
  }

  /** Something that she forgot flies to its place. Her hat goes where a hat belongs. */
  giveBack({ id }: Keepsake, index: number): void {
    const { width, height } = KEEPSAKE_SIZE;
    const [wide, high] = [(width + 8) * ON_SHELF_SCALE, (height + 8) * ON_SHELF_SCALE];
    const picture = this.pictures.paint(wide, high, (pen) => {
      pen.translate(wide / 2, high - 4);
      drawOnShelf(pen, id);
    });
    const image = this.add(this.scene.add.image(0, 0, picture).setOrigin(0.5, (high - 4) / high), 0, 0);
    const isHat = id === 'hat';
    const head = { x: HER_SEAT + 8, y: CABIN.floor - 106 };
    this.flying.push({ image, to: isHat ? head : SHELF_PLACES[index]!, age: this.isStill() ? Infinity : 0, isHat });
  }

  /** One of the nine lamps goes on. */
  light(index: number): void {
    this.lit.add(index);
  }

  /** The view goes through the window. From 0, in the room, to 1, outside. */
  goThrough(share: number): Point {
    const { window } = CABIN;
    const scale = THROUGH ** share;
    const middle = { x: window.x, y: between(window.y, CABIN.height / 2, share) };
    this.room.setPosition(middle.x, middle.y).setScale(scale).setAlpha(1 - ramp(share, 0.86, 1));
    return middle;
  }

  destroy(): void {
    this.room.destroy();
  }

  private drawYou(): void {
    const { you, entered, seated, time } = this;
    const at = between(between(DOOR, BESIDE, entered), YOUR_SEAT, ramp(seated, 0, 0.55));
    const before = you.image.getData('at') as number | undefined;
    const moved = Math.abs(at - (before ?? at));
    you.image.setData('at', at);
    const sits = ramp(seated, 0.5, 1);
    Object.assign(you.pose, {
      time,
      step: (you.pose.step + moved / CYCLE) % 1,
      pace: clamp01(moved / 1.6),
      rest: sits,
      cup: sits > 0.95 ? 1 : 0,
    });
    this.yourCup.setVisible(sits <= 0.95);
    this.place(you, at, sits * CUSHION_LIFT);
    this.paint(you, this.suit);
  }

  private letSteamRise(isStill: boolean): void {
    const { floor, scale, width } = CABIN;
    const from = { x: width / 2 + (2 + SPOUT.x) * scale, y: floor - (17 - SPOUT.y) * scale };
    this.steam.forEach((puff, i) => {
      const age = ((isStill ? 0 : this.time / STEAM.seconds) + i / STEAM.puffs) % 1;
      this.put(puff, from.x + 6 + Math.sin(age * 5 + i * 1.7) * 16 * age, from.y - age * STEAM.rise);
      puff.setScale(0.5 + age * 1.9).setAlpha(Math.sin(age * Math.PI) * 0.5);
    });
  }

  /** In here, a second is a second. Far away from here, it is something else. */
  private moveHand(): void {
    const turn = (Math.floor(this.time) / 60) * Math.PI * 2;
    this.hand
      .clear()
      .lineStyle(1.8, 0xd9694f)
      .lineBetween(-Math.sin(turn) * 7, Math.cos(turn) * 7, Math.sin(turn) * 25, -Math.cos(turn) * 25)
      .fillStyle(0xd9694f)
      .fillCircle(0, 0, 3);
  }

  private moveThings(seconds: number): void {
    const from = { x: BESIDE + 34, y: CABIN.floor - 62 };
    for (const { image, to, isHat, ...thing } of this.flying) {
      const way = ramp(thing.age, 0, FLIGHT.seconds);
      this.put(image, between(from.x, to.x, way), between(from.y, to.y, way) - Math.sin(way * Math.PI) * FLIGHT.bow);
      image.setScale(0.5 + 0.5 * ramp(thing.age, 0, FLIGHT.seconds * 0.6));
      if (!isHat || way < 1) continue;
      this.hat = true;
      image.setVisible(false);
    }
    for (const thing of this.flying) thing.age += seconds;
  }

  private addFigure(facing: -1 | 1): Figure {
    const texture = this.pictures.canvas(FIGURE.width * DETAIL, FIGURE.height * DETAIL);
    const x = FIGURE.feetX / FIGURE.width;
    const image = this.scene.add
      .image(0, 0, texture.key)
      .setOrigin(facing < 0 ? 1 - x : x, FIGURE.feetY / FIGURE.height)
      .setFlipX(facing < 0)
      .setScale(CABIN.scale / DETAIL);
    this.room.add(image);
    const pose: Pose = { step: 0, pace: 0, air: 0, fall: 0, squash: 0, weight: 0.2, scan: 0, rest: 0, swim: 0, tilt: 0, wings: 0, time: 0, scarf: [] };
    return { texture, image, pose, facing };
  }

  private place({ image }: Figure, x: number, lift: number): void {
    this.put(image, x, CABIN.floor + 3 - lift * CABIN.scale);
  }

  private paint({ texture, pose }: Figure, colors: AstronautColors): void {
    const { context } = texture;
    pose.scarf = scarfInWind(pose.time, 1, pose.rest, this.isStill() ? 0.3 : 0.55);
    context.setTransform(1, 0, 0, 1, 0, 0);
    context.clearRect(0, 0, texture.width, texture.height);
    context.setTransform(DETAIL, 0, 0, DETAIL, FIGURE.feetX * DETAIL, FIGURE.feetY * DETAIL);
    drawAstronaut(context, pose, colors);
    texture.refresh();
  }

  private addGlow(color: number, x: number, y: number, width: number, height: number): Phaser.GameObjects.Image {
    return this.add(createGlow(this.scene, color).setDisplaySize(width, height), x, y);
  }

  /** Puts something into the room. Both numbers are places in the picture of the whole room. */
  private add<T extends Phaser.GameObjects.Image | Phaser.GameObjects.Graphics>(thing: T, x: number, y: number): T {
    this.room.add(thing);
    this.put(thing, x, y);
    return thing;
  }

  private put(thing: Phaser.GameObjects.Image | Phaser.GameObjects.Graphics, x: number, y: number): void {
    thing.setPosition(x - CABIN.window.x, y - CABIN.window.y);
  }
}
