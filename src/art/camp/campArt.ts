import type Phaser from 'phaser';
import { TEA, VIEW } from '../../config/tuning';
import type { Camp } from '../../data/camps';
import { clamp01, ramp } from '../../logic/ease';
import { drawAstronaut, WIRE_SUIT, type AstronautColors, type Pose } from '../astronaut';
import { createGlow } from '../glow';
import { addTagged } from '../honest';
import { DEPTH, type ArtKit, type Living, type Moment } from '../kit';
import { METAL, rod } from '../props';
import { scarfInWind } from '../scarfWave';
import { keepBright } from '../selfLit';
import { drawKeepsake, KEEPSAKE_SIZE, LIMA_COLORS } from './keepsakes';
import { addOldPrints } from './oldPrints';
import { CUSHIONS, cushionShape, drawCup, drawCushion, drawKettle, drawRug, drawTable, rugShape, SPOUT, TABLE, tableShape } from './teaThings';

/** The whole picture, and where the middle of the rug is in it. */
const PICTURE = { width: 196, height: 132, footX: 96, footY: 118 };
/** The pole stands behind her cushion and bends over the table. */
const POLE = { x: 78, top: -98, hook: { x: 30, y: -86 } };
const LAMP = { x: POLE.hook.x, y: POLE.hook.y + 17 };
const KETTLE = { x: 3, y: -TABLE.height };
const YOUR_CUP = { x: -12, y: -TABLE.height };
const HER_CUP = { x: 15, y: -TABLE.height };
/** The lamp goes on slowly, like an old one. In seconds. */
const LIGHTS_UP = 1.8;
const STEAM = { puffs: 5, seconds: 3.4, rise: 46, sway: 7 };
/** So close she sees you, and after you were this far away, she says hello again. */
const HELLO = { near: 330, far: 900, seconds: 1.5 };
const FIGURE = { width: 110, height: 100, feetX: 55, feetY: 92, detail: 2 };
/** What she forgot flies over to you in a small bow. */
const GIFT = { seconds: 1.15, bow: 34 };

/** One of the camps that Lima left behind. The lamp is dark until somebody sits down. */
export class CampArt implements Living {
  /** 0 is dark, and 1 is as bright as on her first evening here. */
  private light: number;
  private isLit: boolean;
  private steaming = 0;
  private gift: { from: { x: number; y: number }; age: number } | undefined;
  private readonly y: number;
  private readonly cup: Phaser.GameObjects.Image;
  private readonly forgotten: Phaser.GameObjects.Image | undefined;
  private readonly lights: { image: Phaser.GameObjects.Image; alpha: number }[];
  private readonly puffs: readonly Phaser.GameObjects.Image[];
  private readonly hasLima: boolean;
  private readonly lima: { paint(pose: Pose): void } | undefined;
  /** Seconds since she has seen you. */
  private greetedFor = Infinity;
  private wasFar = true;
  /** True while somebody sits here. */
  isBusy = false;

  /**
   * @param isLit somebody has sat here before
   * @param isTaken what she forgot here is gone already
   * @param lima what she wears, if she sits here herself
   * @param onHello she is happy to see you
   */
  constructor(
    private readonly kit: ArtKit,
    private readonly camp: Camp,
    { isLit, isTaken, lima }: { isLit: boolean; isTaken: boolean; lima?: AstronautColors },
    private readonly onHello: () => void = () => {},
  ) {
    const { scene, stage, pictures, terrain } = kit;
    const { x } = camp;
    this.y = terrain.groundY(x);
    this.isLit = isLit;
    this.light = isLit ? 1 : 0;
    this.hasLima = lima !== undefined;
    if (camp.hasPrints) addOldPrints(kit, camp);
    this.addThings();
    const cup = pictures.paint(24, 24, (pen) => drawCup(pen, 10, 20, CUSHIONS.yours));
    this.cup = stage
      .addPainted(scene.add.image(x + YOUR_CUP.x, this.y + YOUR_CUP.y, cup).setOrigin(10 / 24, 20 / 24), DEPTH.targets + 1);
    if (!isTaken) {
      const { width, height } = KEEPSAKE_SIZE;
      const picture = pictures.paint(width + 8, height + 8, (pen) => {
        pen.translate(width / 2 + 4, height + 2);
        drawKeepsake(pen, camp.keepsake.id);
      });
      this.forgotten = stage.addPainted(
        // If she sits on her cushion herself, it lies next to her.
        scene.add.image(x + (lima ? TEA.seat + 30 : TEA.seat), this.y - (lima ? -3 : 5), picture).setOrigin(0.5, (height + 2) / (height + 8)),
        DEPTH.targets + 2,
      );
    }
    const glow = (dx: number, dy: number, width: number, height: number, alpha: number, depth: number, color = 0xffc07a) => ({
      image: stage.addPainted(keepBright(createGlow(scene, color, x + dx, this.y + dy)).setDisplaySize(width, height).setAlpha(0), depth),
      alpha,
    });
    this.lights = [
      glow(LAMP.x - 12, LAMP.y + 34, 330, 250, 0.34, DEPTH.targets - 1),
      glow(0, 2, 230, 54, 0.4, DEPTH.targets + 1),
      // In front of the shade below a roof, because this is what lights it up.
      glow(LAMP.x, LAMP.y, 92, 92, 0.85, DEPTH.air),
      glow(LAMP.x, LAMP.y, 26, 26, 1, DEPTH.air, 0xfff0cc),
    ];
    if (lima) this.lima = this.addLima(lima);
    const puff = pictures.paintSoft(24, 24, (pen) => {
      const soft = pen.createRadialGradient(12, 12, 0, 12, 12, 12);
      soft.addColorStop(0, 'rgba(255, 246, 232, 0.75)');
      soft.addColorStop(1, 'rgba(255, 246, 232, 0)');
      pen.fillStyle = soft;
      pen.fillRect(0, 0, 24, 24);
    });
    this.puffs = Array.from({ length: STEAM.puffs }, () =>
      stage.addPainted(scene.add.image(0, 0, puff).setAlpha(0), DEPTH.explorer + 1),
    );
  }

  /** Somebody has sat down. From now on, the lamp is on for good. */
  lightUp(): void {
    this.isLit = true;
  }

  /** What she forgot goes over to whoever sits on the other cushion. */
  give(): void {
    const { forgotten } = this;
    if (forgotten) this.gift ??= { from: { x: forgotten.x, y: forgotten.y }, age: 0 };
  }

  /** True while it is still lying there. */
  get hasGift(): boolean {
    return this.forgotten !== undefined && this.gift === undefined;
  }

  update({ seconds, time, explorer, scrollX, back }: Moment): void {
    const isStill = this.kit.isStill();
    const isInView = Math.abs(this.camp.x - scrollX - VIEW.width / 2) < (VIEW.width / 2) * (1 + back) + 120;
    if (this.lima && isInView) this.drawLima(seconds, time, explorer.x);
    const step = seconds / LIGHTS_UP;
    this.light = clamp01(this.light + (this.isLit ? step : -step));
    // A small flame is never completely calm.
    const flicker = isStill ? 1 : 0.93 + 0.05 * Math.sin(time * 7.3) * Math.sin(time * 2.9) + 0.02 * Math.sin(time * 17);
    const glow = this.light ** 1.5 * flicker;
    for (const { image, alpha } of this.lights) image.setAlpha(alpha * glow).setVisible(glow > 0.01);
    this.cup.setVisible(!this.isBusy);
    this.letSteamRise(seconds, time, isStill);
    this.moveGift(seconds, time, isStill);
  }

  /** She drinks her tea. When you come, she puts both arms up. */
  private drawLima(seconds: number, time: number, explorerX: number): void {
    const away = Math.abs(explorerX - this.camp.x);
    if (this.wasFar && away < HELLO.near) {
      this.wasFar = false;
      this.greetedFor = 0;
      this.onHello();
    } else if (away > HELLO.far) this.wasFar = true;
    this.greetedFor += seconds;
    const cheer = clamp01(Math.min(this.greetedFor / 0.18, (HELLO.seconds - this.greetedFor) / 0.35));
    this.lima?.paint({
      step: 0, pace: 0, air: 0, fall: 0, squash: 0, weight: 0.2, scan: 0, rest: 1, swim: 0, tilt: 0, wings: 0,
      cheer,
      cup: cheer > 0.05 ? 0 : 1,
      time: time + 2.4,
      scarf: scarfInWind(time, 1, 1, this.kit.planet.isAirless || this.kit.isStill() ? 0.3 : 0.7),
    });
  }

  /** On her own cushion, with a wire version for Reality View. She looks at you, and not at the camera. */
  private addLima(suit: AstronautColors): { paint(pose: Pose): void } {
    const { scene, stage, pictures } = this.kit;
    const { width, height, feetX, feetY, detail } = FIGURE;
    const looks = ([[suit, 'addPainted'], [WIRE_SUIT, 'addHonest']] as const).map(([colors, add]) => {
      const texture = pictures.canvas(width * detail, height * detail);
      const image = scene.add
        .image(this.camp.x + TEA.seat, this.y - 5, texture.key)
        .setOrigin(1 - feetX / width, feetY / height)
        .setFlipX(true)
        .setScale(1 / detail);
      stage[add](image, DEPTH.targets + 3);
      return { colors, texture };
    });
    return {
      paint: (pose) => {
        for (const { colors, texture } of looks) {
          // Only what can be seen has to be painted.
          if (colors === WIRE_SUIT && stage.realityAmount === 0) continue;
          const { context } = texture;
          context.setTransform(1, 0, 0, 1, 0, 0);
          context.clearRect(0, 0, texture.width, texture.height);
          context.setTransform(detail, 0, 0, detail, feetX * detail, feetY * detail);
          drawAstronaut(context, pose, colors);
          texture.refresh();
        }
      },
    };
  }

  private letSteamRise(seconds: number, time: number, isStill: boolean): void {
    this.steaming = clamp01(this.steaming + (this.isBusy ? seconds / 2.2 : -seconds / 3));
    const from = { x: this.camp.x + KETTLE.x + SPOUT.x, y: this.y + KETTLE.y + SPOUT.y };
    this.puffs.forEach((puff, i) => {
      const age = ((isStill ? 0 : time / STEAM.seconds) + i / STEAM.puffs) % 1;
      const visible = Math.sin(age * Math.PI) * this.steaming * 0.55;
      puff
        .setVisible(visible > 0.01)
        .setPosition(from.x + 3 + Math.sin(age * 5 + i * 1.7) * STEAM.sway * age + age * 6, from.y - age * STEAM.rise)
        .setScale(0.35 + age * 0.95)
        .setAlpha(visible);
    });
  }

  private moveGift(seconds: number, time: number, isStill: boolean): void {
    const { forgotten, gift, camp } = this;
    if (!forgotten) return;
    if (!gift) {
      // It is the only thing here that moves. So everybody looks at it.
      if (!isStill) forgotten.setScale(1 + 0.025 * Math.sin(time * 2.2));
      return;
    }
    gift.age += seconds;
    const way = ramp(gift.age, 0, GIFT.seconds);
    forgotten
      .setDepth(DEPTH.explorer + 2)
      .setPosition(
        gift.from.x + (camp.x - TEA.seat + 9 - gift.from.x) * way,
        gift.from.y + (this.y - 26 - gift.from.y) * way - Math.sin(way * Math.PI) * GIFT.bow,
      )
      .setScale(1 - 0.35 * way)
      .setAlpha(1 - ramp(gift.age, GIFT.seconds + 0.5, GIFT.seconds + 1))
      .setVisible(gift.age < GIFT.seconds + 1);
  }

  /** Everything that never moves, in one picture. */
  private addThings(): void {
    const { width, height, footX, footY } = PICTURE;
    const half = TEA.width / 2;
    const outline = new Path2D();
    const at = new DOMMatrix().translateSelf(footX, footY);
    const pole = new Path2D(`M${POLE.x} 4 L${POLE.x - 3} ${POLE.top + 22} Q${POLE.x - 5} ${POLE.top} ${POLE.hook.x} ${POLE.hook.y}`);
    const lantern = new Path2D();
    lantern.roundRect(LAMP.x - 7, LAMP.y - 9, 14, 18, 5);
    for (const shape of [rugShape(half), cushionShape(-TEA.seat), cushionShape(TEA.seat), tableShape(), pole, lantern]) {
      outline.addPath(shape, at);
    }
    const net = new Path2D();
    for (let x = -half + 16; x < half; x += 16) net.addPath(new Path2D(`M${x} -3 L${x * 1.06} 7`), at);
    addTagged(this.kit, {
      tag: 'imagined',
      x: this.camp.x - footX,
      y: this.y - footY,
      width,
      height,
      depth: DEPTH.targets,
      outline,
      net,
      isHollow: true,
      draw: (pen) => {
        pen.save();
        pen.translate(footX, footY);
        this.drawPole(pen, pole, lantern);
        drawRug(pen, half);
        drawCushion(pen, -TEA.seat, CUSHIONS.yours);
        drawCushion(pen, TEA.seat, CUSHIONS.hers, 1);
        drawTable(pen);
        // If she is here, her cup is in her hand.
        if (!this.hasLima) drawCup(pen, HER_CUP.x, HER_CUP.y, CUSHIONS.hers);
        drawKettle(pen, KETTLE.x, KETTLE.y);
        pen.restore();
      },
    });
  }

  private drawPole(pen: CanvasRenderingContext2D, pole: Path2D, lantern: Path2D): void {
    pen.lineCap = 'round';
    for (const [width, color] of [[6.4, METAL.outline], [3.4, LIMA_COLORS.wood]] as const) {
      pen.lineWidth = width;
      pen.strokeStyle = color;
      pen.stroke(pole);
    }
    // Her little flag. It has hung here for forty years, and it shows.
    const flag = new Path2D(`M${POLE.x - 3} ${POLE.top + 30} l17 4 l-5 5 l6 6 l-18 2Z`);
    pen.lineWidth = 2.6;
    pen.strokeStyle = METAL.outline;
    pen.stroke(flag);
    pen.fillStyle = LIMA_COLORS.coral;
    pen.fill(flag);
    rod(pen, { x: LAMP.x, y: POLE.hook.y }, { x: LAMP.x, y: LAMP.y - 9 }, 1.4, METAL.shade);
    pen.lineWidth = 2.8;
    pen.strokeStyle = METAL.outline;
    pen.stroke(lantern);
    pen.fillStyle = '#6a4a52';
    pen.fill(lantern);
    pen.fillStyle = '#c9a07a';
    pen.beginPath();
    pen.roundRect(LAMP.x - 4, LAMP.y - 5, 8, 11, 3);
    pen.fill();
    for (const y of [LAMP.y - 9, LAMP.y + 7]) {
      pen.fillStyle = LIMA_COLORS.woodDark;
      pen.beginPath();
      pen.roundRect(LAMP.x - 8, y, 16, 3, 1.4);
      pen.fill();
    }
  }
}
