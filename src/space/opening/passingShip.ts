import type Phaser from 'phaser';
import { createGlow } from '../../art/glow';
import { DETAIL, paintTexture, placePicture, type Pen, type PictureSize } from '../../art/paintTexture';
import { Random } from '../../art/random';
import { clamp01, ramp } from '../../logic/ease';
import { LENS } from '../../logic/voyage';

/**
 * The ship of Lima from behind, against the light. It passes right above your head and gets
 * smaller and smaller, until it is only a dot in front of the star.
 *
 * The rest of the game shows ships from the side, as in a picture book. Here it is a real,
 * heavy machine: plates, rivets, pipes, and an engine that is too bright to look at.
 */

const KEY = 'opening-ship-from-behind';
const HULL = 300;
const ROOM = 470;
const SIZE: PictureSize = { width: ROOM * 2, height: ROOM * 2, originX: ROOM, originY: ROOM };
const BELL = HULL * 0.36;
/** The rings of plates between the engine and the edge, and how many plates each of them has. */
const PLATES = { rings: [0.43, 0.57, 0.74, 0.89, 1], count: [9, 12, 18, 18] };

/** How big it really is, and where it starts: above you, and a bit to the left. In units of space. */
const SHIP = { radius: 0.1, aside: -0.045, above: -0.165 };
/** When it comes, how far away it is then, and how much farther it gets every second. */
const FLIES = { from: 0.7, near: 0.13, faster: 0.78, until: 7.4 };
/** The place in the picture that it flies to, compared with the star. */
const GOAL = { x: -13, y: 9 };

const arc = (pen: Pen, radius: number, from = 0, to = Math.PI * 2): void => {
  pen.beginPath();
  pen.arc(0, 0, radius, from, to);
};

function paintLegs(pen: Pen): void {
  for (const turn of [Math.PI / 2, Math.PI / 2 + 2.15, Math.PI / 2 - 2.15]) {
    pen.save();
    pen.rotate(turn);
    const metal = pen.createLinearGradient(0, -20, 0, 20);
    metal.addColorStop(0, '#ffb27a');
    metal.addColorStop(0.14, '#3a2a2c');
    metal.addColorStop(0.8, '#120d13');
    metal.addColorStop(1, '#d9804c');
    pen.fillStyle = metal;
    pen.fillRect(HULL * 0.6, -15, HULL * 0.68, 30);
    pen.fillStyle = '#17121a';
    pen.fillRect(HULL * 0.98, -22, 26, 44);
    for (const at of [1.07, 1.11, 1.15]) {
      pen.fillStyle = 'rgba(255, 176, 124, 0.3)';
      pen.fillRect(HULL * at, -17, 2.5, 34);
    }
    // The foot: a thick, round plate with a worn sole. We look at it from behind and a bit from the side.
    const sole = pen.createLinearGradient(HULL * 1.2, 0, HULL * 1.34, 0);
    sole.addColorStop(0, '#120d13');
    sole.addColorStop(0.55, '#2a1f24');
    sole.addColorStop(0.9, '#5c3d36');
    sole.addColorStop(1, '#ffbd8a');
    pen.beginPath();
    pen.ellipse(HULL * 1.255, 0, 17, 60, 0, Math.PI / 2, -Math.PI / 2);
    pen.lineTo(HULL * 1.3, -60);
    pen.ellipse(HULL * 1.3, 0, 17, 60, 0, -Math.PI / 2, Math.PI / 2);
    pen.closePath();
    pen.fillStyle = sole;
    pen.fill();
    for (const y of [-38, -19, 0, 19, 38]) {
      pen.fillStyle = 'rgba(0, 0, 0, 0.45)';
      pen.fillRect(HULL * 1.215, y - 1.5, HULL * 0.12, 3);
    }
    pen.restore();
  }
}

function paintHull(pen: Pen): void {
  const body = pen.createRadialGradient(0, 0, BELL, 0, 0, HULL);
  body.addColorStop(0, '#3b2a29');
  body.addColorStop(0.35, '#221a20');
  body.addColorStop(0.8, '#17131b');
  body.addColorStop(1, '#2c2126');
  arc(pen, HULL);
  pen.fillStyle = body;
  pen.fill();

  const dice = new Random(41);
  const random = (): number => dice.next();
  PLATES.count.forEach((count, ring) => {
    const [inner, outer] = [PLATES.rings[ring] * HULL, PLATES.rings[ring + 1] * HULL];
    const shift = ring * 0.37;
    for (let i = 0; i < count; i++) {
      const [from, to] = [shift + (i / count) * Math.PI * 2, shift + ((i + 1) / count) * Math.PI * 2];
      pen.beginPath();
      pen.arc(0, 0, outer, from, to);
      pen.arc(0, 0, inner, to, from, true);
      pen.closePath();
      const shade = random();
      pen.fillStyle = shade > 0.5 ? `rgba(255, 214, 190, ${(shade - 0.5) * 0.11})` : `rgba(0, 0, 0, ${(0.5 - shade) * 0.5})`;
      pen.fill();
      // Every gap between two plates has a dark side and a bright one.
      pen.lineWidth = 2.4;
      pen.strokeStyle = 'rgba(0, 0, 0, 0.6)';
      pen.stroke();
      pen.beginPath();
      pen.arc(0, 0, outer - 2.4, from + 0.012, to - 0.012);
      pen.lineWidth = 0.9;
      pen.strokeStyle = 'rgba(255, 190, 150, 0.22)';
      pen.stroke();
      for (let k = 1; k < 7; k++) {
        const angle = from + ((to - from) * k) / 7;
        pen.beginPath();
        pen.arc(Math.cos(angle) * (outer - 8), Math.sin(angle) * (outer - 8), 1.3, 0, Math.PI * 2);
        pen.fillStyle = 'rgba(255, 200, 165, 0.3)';
        pen.fill();
      }
    }
  });
  // It has been far out before.
  for (let i = 0; i < 46; i++) {
    const [angle, far, long] = [random() * Math.PI * 2, (0.46 + random() * 0.5) * HULL, 8 + random() * 44];
    pen.save();
    pen.rotate(angle);
    pen.fillStyle = `rgba(0, 0, 0, ${0.08 + random() * 0.2})`;
    pen.fillRect(far, -1 - random() * 2, Math.min(long, HULL - far), 2 + random() * 3);
    pen.restore();
  }
}

function paintName(pen: Pen): void {
  pen.save();
  pen.font = '700 27px "Segoe UI", system-ui, sans-serif';
  pen.textAlign = 'center';
  pen.textBaseline = 'middle';
  pen.fillStyle = 'rgba(255, 224, 200, 0.42)';
  // Painted around the hull with a stencil, one letter after the other.
  'RANGER  01'.split('').forEach((letter, i, all) => {
    const angle = -Math.PI / 2 + (i - (all.length - 1) / 2) * 0.115;
    pen.save();
    pen.rotate(angle + Math.PI / 2);
    pen.fillText(letter, 0, -HULL * 0.655);
    pen.restore();
  });
  pen.restore();
}

function paintEngine(pen: Pen): void {
  const dice = new Random(7);
  // Pipes and small engines around the big one.
  for (let i = 0; i < 6; i++) {
    pen.save();
    pen.rotate((i / 6) * Math.PI * 2 + 0.5);
    pen.fillStyle = '#0f0b10';
    pen.fillRect(BELL * 0.8, -7, HULL * 0.17, 14);
    pen.beginPath();
    pen.arc(HULL * 0.48, 0, 13 + dice.next() * 3, 0, Math.PI * 2);
    pen.fillStyle = '#0c090d';
    pen.fill();
    pen.lineWidth = 3;
    pen.strokeStyle = '#7d5444';
    pen.stroke();
    pen.restore();
  }
  const rim = pen.createRadialGradient(0, 0, BELL * 0.72, 0, 0, BELL);
  rim.addColorStop(0, '#ffdcae');
  rim.addColorStop(0.25, '#c96b38');
  rim.addColorStop(0.6, '#40262a');
  rim.addColorStop(0.86, '#8a5a48');
  rim.addColorStop(1, '#150f14');
  arc(pen, BELL);
  pen.fillStyle = rim;
  pen.fill();
  for (const share of [0.97, 0.9, 0.82]) {
    arc(pen, BELL * share);
    pen.lineWidth = 1.4;
    pen.strokeStyle = 'rgba(20, 10, 12, 0.6)';
    pen.stroke();
  }
  const fire = pen.createRadialGradient(0, 0, 0, 0, 0, BELL * 0.76);
  fire.addColorStop(0, '#fffdf4');
  fire.addColorStop(0.42, '#fff0cf');
  fire.addColorStop(0.72, '#ffbe72');
  fire.addColorStop(1, '#f07a35');
  arc(pen, BELL * 0.76);
  pen.fillStyle = fire;
  pen.fill();
  // Its light runs over the plates next to it.
  const spill = pen.createRadialGradient(0, 0, BELL * 0.9, 0, 0, HULL * 0.92);
  spill.addColorStop(0, 'rgba(255, 150, 80, 0.55)');
  spill.addColorStop(0.3, 'rgba(255, 130, 66, 0.2)');
  spill.addColorStop(1, 'rgba(255, 120, 60, 0)');
  pen.globalCompositeOperation = 'lighter';
  arc(pen, HULL);
  pen.fillStyle = spill;
  pen.fill();
  pen.globalCompositeOperation = 'source-over';
}

function paintShip(pen: Pen): void {
  // The antenna, with a small lamp at its end.
  pen.lineCap = 'round';
  pen.lineWidth = 7;
  pen.strokeStyle = '#1a141b';
  pen.beginPath();
  pen.moveTo(20, -HULL * 0.9);
  pen.quadraticCurveTo(36, -HULL * 1.2, 24, -HULL * 1.42);
  pen.stroke();
  pen.lineWidth = 1.8;
  pen.strokeStyle = '#ffb47c';
  pen.stroke();
  paintLegs(pen);
  paintHull(pen);
  paintName(pen);
  paintEngine(pen);
  // The star is in front of it. So a thin line of light runs all around the edge.
  for (const [width, color] of [[16, 'rgba(255, 128, 62, 0.14)'], [7, 'rgba(255, 160, 96, 0.4)'], [2.6, '#ffe3c2']] as const) {
    arc(pen, HULL - width / 2);
    pen.lineWidth = width;
    pen.strokeStyle = color;
    pen.stroke();
  }
}

/** The picture of the ship from behind, for everybody who needs it. Take it away with `forgetShip`. */
export const addShipFromBehind = (scene: Phaser.Scene): Phaser.GameObjects.Image =>
  scene.add.existing(placePicture(scene, paintTexture(scene, KEY, SIZE, paintShip), SIZE));
export const forgetShip = (scene: Phaser.Scene): void => void scene.textures.remove(KEY);
/** At this scale, its hull has a radius of one pixel. */
export const SHIP_UNIT = 1 / HULL / DETAIL;

export class PassingShip {
  private readonly ship: Phaser.GameObjects.Image;
  private readonly fire: Phaser.GameObjects.Image;
  private readonly wash: Phaser.GameObjects.Image;
  private readonly lamp: Phaser.GameObjects.Image;

  constructor(private readonly scene: Phaser.Scene) {
    this.ship = addShipFromBehind(scene);
    this.lamp = scene.add.existing(createGlow(scene, 0x6ff0dc));
    this.fire = scene.add.existing(createGlow(scene, 0xffa45c));
    // The star is so bright that its light spills over everything in front of it.
    this.wash = scene.add.existing(createGlow(scene, 0xff7636));
  }

  /**
   * @param sun where the star is in the picture, and how big it is
   * @param light how bright the star is
   */
  update(age: number, sun: { x: number; y: number; radius: number }, light: number, isStill: boolean): void {
    const passed = age - FLIES.from;
    const gone = ramp(age, FLIES.until - 0.9, FLIES.until);
    const isHere = passed > 0 && gone < 1;
    for (const part of [this.ship, this.fire, this.lamp, this.wash]) part.setVisible(isHere);
    if (!isHere) return;
    const far = isStill ? 5 : FLIES.near * Math.exp(FLIES.faster * passed);
    const scale = LENS / far;
    const radius = SHIP.radius * scale;
    const x = sun.x + GOAL.x + SHIP.aside * scale;
    const y = sun.y + GOAL.y + SHIP.above * scale;
    const roll = isStill ? 0 : 0.34 * Math.exp(-passed * 0.5) + Math.sin(age * 0.9) * 0.02;
    const flicker = isStill ? 1 : 1 + Math.sin(age * 43) * 0.03 + Math.sin(age * 71) * 0.03;
    const seen = 1 - gone;
    this.ship.setPosition(x, y).setScale(radius * SHIP_UNIT).setRotation(roll).setAlpha(seen);
    const bloom = Math.max(radius * 2.3, 20) * flicker;
    this.fire.setPosition(x, y).setDisplaySize(bloom, bloom).setAlpha(0.85 * seen);
    const blink = isStill || Math.sin(age * 5.2) > 0.2 ? 1 : 0.15;
    const [tipX, tipY] = [24, -HULL * 1.42];
    const size = radius / HULL;
    this.lamp
      .setPosition(x + (tipX * Math.cos(roll) - tipY * Math.sin(roll)) * size, y + (tipX * Math.sin(roll) + tipY * Math.cos(roll)) * size)
      .setDisplaySize(Math.max(5, radius * 0.34), Math.max(5, radius * 0.34))
      .setAlpha(blink * seen);
    this.wash.setPosition(sun.x, sun.y).setDisplaySize(sun.radius * 6.5, sun.radius * 6.5).setAlpha(0.3 * light * clamp01(seen));
  }

  dispose(): void {
    forgetShip(this.scene);
  }
}
