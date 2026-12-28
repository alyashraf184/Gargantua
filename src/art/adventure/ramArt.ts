import type Phaser from 'phaser';
import type { Guardian, GuardianMood } from '../../logic/adventure/guardian';
import type { Point } from '../field';
import { createGlow } from '../glow';
import { DEPTH, type ArtKit, type Moment } from '../kit';
import { Random } from '../random';
import { Figure } from './figure';
import type { GuardianBody } from './guardianArt';
import type { CreatureLook } from './looks';

const WOOL = { width: 214, height: 150 };
/** The middle of its belly. */
const BELLY = { x: 104, y: 132 };
const HEAD = { width: 116, height: 112, neck: { x: 34, y: 54 } };
/** The curl of its horn: it starts on the forehead, goes back, and comes around to the front again. */
const HORN = { x: 40, y: 52, turns: 1.55, radius: 31, thick: 13.5 };
const LEG = { width: 34, height: 50 };
const LEG_LENGTH = 34;
const DEPTH_OF_WOOL = DEPTH.explorer - 4;

/** How it holds itself. All numbers glide from one mood to the next. */
interface Stance {
  /** Above zero it looks down. */
  nod: number;
  /** 0 is lying on the ground, and 1 is standing. */
  legs: number;
  /** 1 is its usual height. */
  squash: number;
  /** How far it leans forward. */
  lean: number;
}

const STANDING: Stance = { nod: 0.05, legs: 1, squash: 1, lean: 0 };
const LYING: Stance = { nod: 0.38, legs: 0.05, squash: 0.98, lean: 0 };

const STANCES: Readonly<Partial<Record<GuardianMood, Stance>>> = {
  asleep: LYING,
  calm: { ...LYING, nod: 0.12 },
  crouching: { nod: 0.2, legs: 0.35, squash: 0.88, lean: -0.05 },
  leaping: { nod: -0.15, legs: 0.85, squash: 1.05, lean: 0 },
  roaring: { nod: -0.5, legs: 1, squash: 1.03, lean: -0.08 },
  // Head down, and horns to the front.
  aiming: { nod: 0.66, legs: 0.86, squash: 0.97, lean: 0.07 },
  charging: { nod: 0.74, legs: 0.92, squash: 0.96, lean: 0.12 },
  dizzy: { nod: 0.22, legs: 0.62, squash: 0.96, lean: 0 },
  startled: { nod: -0.1, legs: 0.7, squash: 0.95, lean: -0.05 },
};

type Face = 'awake' | 'roaring' | 'sleepy';

const FACES: Readonly<Partial<Record<GuardianMood, Face>>> = {
  asleep: 'sleepy',
  calm: 'sleepy',
  startled: 'sleepy',
  roaring: 'roaring',
};

/** A ram with wool of ash, and with horns that are striped like the stones around it. */
export class RamBody implements GuardianBody {
  private readonly wool: Figure;
  private readonly faces: Readonly<Record<Face, Figure>>;
  /** The two on the far side first. */
  private readonly legs: readonly Figure[];
  /** Its horns get hot before it runs. */
  private readonly glow: Phaser.GameObjects.Image;
  private readonly now: Stance;

  constructor(
    private readonly kit: ArtKit,
    private readonly guardian: Guardian,
    look: CreatureLook,
  ) {
    this.legs = [true, true, false, false].map((isFar) => addLeg(kit, look, isFar));
    this.wool = addWool(kit, look);
    this.faces = {
      awake: addHead(kit, look, 'awake'),
      roaring: addHead(kit, look, 'roaring'),
      sleepy: addHead(kit, look, 'sleepy'),
    };
    this.glow = kit.stage.addPainted(createGlow(kit.scene, 0xff9a3c), DEPTH_OF_WOOL + 2);
    this.now = { ...(STANCES[guardian.mood] ?? STANDING) };
  }

  pose({ seconds, time }: Moment): Point {
    const { guardian, kit, now } = this;
    const { x, y, facing, mood, since } = guardian;
    const isStill = kit.isStill();
    const wanted = STANCES[mood] ?? STANDING;
    const share = isStill ? 1 : 1 - Math.exp(-9 * seconds);
    for (const key of ['nod', 'legs', 'squash', 'lean'] as const) now[key] += (wanted[key] - now[key]) * share;

    const wave = (speed: number, late = 0): number => (isStill ? 0 : Math.sin(time * speed - late));
    const isDizzy = mood === 'dizzy';
    const isRunning = mood === 'charging';
    const isShaking = mood === 'waking' || mood === 'crouching' || mood === 'roaring';
    const shake = isShaking ? wave(66) * 1.8 : 0;
    const hop = mood === 'startled' && !isStill ? Math.abs(Math.sin(since * 9)) * 9 : 0;
    // It gallops: the whole body rocks back and forth.
    const gallop = isRunning ? wave(21) : 0;
    const breath = wave(mood === 'asleep' || mood === 'calm' ? 1.4 : 2.6) * 0.014;
    const isRising = mood === 'leaping' ? Math.min(1, since) - 0.5 : 0;
    const tilt = (now.lean + (isDizzy ? wave(3.1) * 0.07 : isRising * 0.4 + gallop * 0.06)) * facing;
    const nod = now.nod + (isDizzy ? wave(4.3) * 0.3 : mood === 'calm' ? wave(1.1) * 0.06 : gallop * 0.05);

    const belly = { x: x + shake, y: y - 6 - now.legs * LEG_LENGTH - hop - Math.abs(gallop) * 5 };
    const at = (ahead: number, up: number): Point => {
      const [dx, dy] = [ahead * facing, -up * now.squash];
      return {
        x: belly.x + dx * Math.cos(tilt) - dy * Math.sin(tilt),
        y: belly.y + dx * Math.sin(tilt) + dy * Math.cos(tilt),
      };
    };
    this.wool.place({ ...belly, turn: tilt, scaleX: facing, scaleY: now.squash + breath });

    const neck = at(58, 62);
    const face = FACES[mood] ?? 'awake';
    for (const name of ['awake', 'roaring', 'sleepy'] as const) {
      if (name === face) this.faces[name].place({ ...neck, turn: tilt + nod * facing, scaleX: facing });
      else this.faces[name].hide();
    }
    const heat = mood === 'aiming' ? Math.min(1, since * 1.6) : isRunning ? 1 : 0;
    this.glow
      .setVisible(heat > 0)
      .setPosition(neck.x + 8 * facing, neck.y + 4)
      .setDisplaySize(170, 170)
      .setAlpha(0.6 * heat + 0.08 * wave(17) * heat);

    [50, -44, 38, -58].forEach((ahead, i) => {
      const isFront = ahead > 0;
      // Before it runs, one front leg scrapes the ground.
      const scrape = mood === 'aiming' && i === 2 ? Math.max(0, wave(13)) * 0.6 : 0;
      const step = isRunning ? wave(21, i * 1.3) * 0.75 : 0;
      const spread = mood === 'leaping' ? 0.4 * (isFront ? -1 : 1) : 0;
      this.legs[i]?.place({
        ...at(ahead, 8),
        turn: (step + spread + scrape) * facing,
        scaleX: facing,
        scaleY: 0.4 + 0.6 * now.legs,
      });
    });
    return at(84, 96);
  }

  hide(): void {
    this.wool.hide();
    this.glow.setVisible(false);
    for (const part of [...this.legs, ...Object.values(this.faces)]) part.hide();
  }
}

interface Curl {
  x: number;
  y: number;
  size: number;
}

/** The one line around many circles that lie on top of each other, seen from their middle. */
function edgeOf(curls: readonly Curl[]): Path2D {
  const [x, y] = [104, 80];
  const edge = new Path2D();
  for (let i = 0; i < 180; i++) {
    const angle = (i / 180) * Math.PI * 2;
    const [across, down] = [Math.cos(angle), Math.sin(angle)];
    const reach = curls.map((curl) => {
      const along = (curl.x - x) * across + (curl.y - y) * down;
      const beside = (curl.x - x) ** 2 + (curl.y - y) ** 2 - along ** 2;
      return beside > curl.size ** 2 ? 0 : along + Math.sqrt(curl.size ** 2 - beside);
    });
    const far = Math.max(...reach);
    edge.lineTo(x + across * far, y + down * far);
  }
  edge.closePath();
  return edge;
}

/** Many round curls, like a cloud. Every curl has rings, like a small cut stone. */
function addWool(kit: ArtKit, look: CreatureLook): Figure {
  const { width, height } = WOOL;
  const random = new Random('ash wool');
  const curls: Curl[] = [];
  // The ones along the edge first, then the ones that lie in front of them.
  for (let i = 0; i < 17; i++) {
    const angle = (i / 17) * Math.PI * 2;
    curls.push({ x: 104 + Math.cos(angle) * 74, y: 80 + Math.sin(angle) * 42, size: random.between(21, 27) });
  }
  for (const [x, y] of [[62, 74], [100, 60], [142, 72], [80, 98], [122, 98], [104, 80], [156, 92], [48, 92]]) {
    curls.push({ x, y, size: random.between(22, 29) });
  }
  // Its short tail counts as well.
  const cloud = edgeOf([...curls, { x: 18, y: 64, size: 12 }]);
  const swirls = new Path2D();
  for (const { x, y, size } of curls.slice(17)) {
    swirls.moveTo(x + size * 0.6, y);
    swirls.arc(x, y, size * 0.6, 0, Math.PI * 1.4);
  }
  return new Figure(kit, {
    width,
    height,
    pivot: BELLY,
    depth: DEPTH_OF_WOOL,
    outline: cloud,
    net: swirls,
    draw: (context) => {
      context.lineJoin = 'round';
      context.lineWidth = 6;
      context.strokeStyle = look.outline;
      context.stroke(cloud);
      context.fillStyle = '#a4929a';
      context.fill(cloud);
      for (const [i, { x, y, size }] of curls.entries()) {
        const rings = i % 5 === 2 ? ['#8c7a84', '#d9a45a', '#a08e96', '#e8d6cc'] : ['#8c7a84', '#b4a2a6', '#a08e96', '#d8c8c4'];
        rings.forEach((color, ring) => {
          context.beginPath();
          // The rings sit closer to the light, so every curl looks round.
          context.arc(x + ring * 1.7, y - ring * 1.9, size * (1 - ring * 0.23), 0, Math.PI * 2);
          context.fillStyle = color;
          context.fill();
        });
      }
      context.save();
      context.clip(cloud);
      const dusk = context.createLinearGradient(0, 40, 0, height);
      dusk.addColorStop(0, 'rgba(40, 20, 44, 0)');
      dusk.addColorStop(1, 'rgba(40, 20, 44, 0.62)');
      context.fillStyle = dusk;
      context.fillRect(0, 0, width, height);
      // Embers that got caught in its wool.
      for (let i = 0; i < 9; i++) {
        context.beginPath();
        context.arc(random.between(44, 166), random.between(64, 116), random.between(1.2, 2.6), 0, Math.PI * 2);
        context.fillStyle = look.light;
        context.fill();
      }
      context.restore();
    },
  });
}

/** Points along the horn, from its root on the forehead to its tip. */
function hornPoints(): { x: number; y: number; size: number }[] {
  const { x, y, turns, radius, thick } = HORN;
  return Array.from({ length: 90 }, (_, i) => {
    const t = i / 89;
    const angle = -0.25 * Math.PI - t * turns * Math.PI * 2;
    const away = radius * (1 - 0.72 * t);
    return { x: x + Math.cos(angle) * away * 0.96, y: y + Math.sin(angle) * away, size: thick * (1 - 0.74 * t) };
  });
}

/** It looks to the right. */
function addHead(kit: ArtKit, look: CreatureLook, face: Face): Figure {
  const { width, height, neck } = HEAD;
  const skull = new Path2D();
  skull.moveTo(30, 34);
  skull.bezierCurveTo(50, 18, 74, 24, 84, 42);
  skull.bezierCurveTo(98, 56, 108, 66, 106, 78);
  skull.bezierCurveTo(104, 88, 90, 90, 80, 84);
  skull.bezierCurveTo(60, 82, 40, 84, 30, 72);
  skull.closePath();
  const jaw = new Path2D();
  jaw.moveTo(60, 80);
  jaw.quadraticCurveTo(82, 90, 98, 88);
  jaw.quadraticCurveTo(94, 106, 78, 102);
  jaw.quadraticCurveTo(64, 98, 60, 80);
  jaw.closePath();
  const horn = hornPoints();
  const curl = new Path2D();
  for (const { x, y } of horn) curl.lineTo(x, y);
  const outline = new Path2D();
  outline.addPath(skull);
  if (face === 'roaring') outline.addPath(jaw);
  return new Figure(kit, {
    width,
    height,
    pivot: neck,
    depth: DEPTH_OF_WOOL + 1,
    outline,
    net: curl,
    draw: (context) => {
      context.lineJoin = 'round';
      context.lineCap = 'round';
      context.lineWidth = 5;
      context.strokeStyle = look.outline;
      if (face === 'roaring') {
        context.stroke(jaw);
        context.fillStyle = '#8a3a34';
        context.fill(jaw);
      }
      context.stroke(skull);
      const skin = context.createLinearGradient(40, 24, 96, 90);
      skin.addColorStop(0, '#4a3a4a');
      skin.addColorStop(0.6, '#64505e');
      skin.addColorStop(1, '#8c727a');
      context.fillStyle = skin;
      context.fill(skull);

      // A nose, a mouth, and an eye that glows.
      context.lineWidth = 2.6;
      context.beginPath();
      context.moveTo(97, 70);
      context.quadraticCurveTo(102, 71, 102, 75);
      if (face !== 'roaring') {
        context.moveTo(101, 82);
        context.quadraticCurveTo(92, 82, 86, 78);
      }
      context.stroke();
      if (face === 'sleepy') {
        context.lineWidth = 3;
        context.strokeStyle = look.light;
        context.beginPath();
        context.arc(80, 52, 6, 0.1 * Math.PI, 0.9 * Math.PI);
        context.stroke();
      } else {
        context.beginPath();
        context.ellipse(80, 54, 6.6, 5.6, 0.3, 0, Math.PI * 2);
        context.fillStyle = look.light;
        context.fill();
        context.lineWidth = 2.4;
        context.strokeStyle = look.outline;
        context.stroke();
        context.beginPath();
        context.arc(82, 55, 2.4, 0, Math.PI * 2);
        context.fillStyle = look.outline;
        context.fill();
        // A brow that makes it look very sure of itself.
        context.lineWidth = 4;
        context.beginPath();
        context.moveTo(71, 44);
        context.lineTo(89, 50);
        context.stroke();
      }
      paintHorn(context, look, horn);
    },
  });
}

/** From the tip to the root, so that every ring lies on top of the smaller one before it. */
function paintHorn(
  context: CanvasRenderingContext2D,
  look: CreatureLook,
  horn: readonly { x: number; y: number; size: number }[],
): void {
  const disc = (x: number, y: number, size: number, color: string): void => {
    context.beginPath();
    context.arc(x, y, size, 0, Math.PI * 2);
    context.fillStyle = color;
    context.fill();
  };
  for (const { x, y, size } of horn) disc(x, y, size + 3, look.outline);
  const bands = ['#e8b84e', '#c4703c', '#ffe9ae', '#8a4a3c', '#f0c552', '#a85a3a'];
  for (let i = horn.length - 1; i >= 0; i--) {
    const { x, y, size } = horn[i];
    disc(x, y, size, bands[Math.floor(i / 5) % bands.length] ?? look.shine);
  }
  // Light along its upper side.
  context.lineWidth = 2.4;
  context.strokeStyle = 'rgba(255, 246, 214, 0.75)';
  context.beginPath();
  for (const { x, y, size } of horn.slice(3, 40)) context.lineTo(x - size * 0.2, y - size * 0.45);
  context.stroke();
}

/** It hangs down from its hip, so that it can swing. */
function addLeg(kit: ArtKit, look: CreatureLook, isFar: boolean): Figure {
  const { width, height } = LEG;
  const middle = width / 2;
  const leg = new Path2D();
  leg.moveTo(middle - 9, 2);
  leg.lineTo(middle - 6, 36);
  leg.lineTo(middle + 6, 36);
  leg.lineTo(middle + 9, 2);
  leg.closePath();
  const hoof = new Path2D();
  hoof.moveTo(middle - 8, 35);
  hoof.lineTo(middle + 8, 35);
  hoof.lineTo(middle + 12, 47);
  hoof.lineTo(middle - 10, 47);
  hoof.closePath();
  const outline = new Path2D();
  for (const part of [leg, hoof]) outline.addPath(part);
  return new Figure(kit, {
    width,
    height,
    pivot: { x: middle, y: 4 },
    depth: DEPTH_OF_WOOL - 1,
    outline,
    draw: (context) => {
      context.lineJoin = 'round';
      context.lineWidth = 4;
      context.strokeStyle = look.outline;
      context.stroke(outline);
      context.fillStyle = isFar ? '#372c3c' : '#54445a';
      context.fill(leg);
      context.fillStyle = isFar ? '#8a5a34' : '#e8b84e';
      context.fill(hoof);
    },
  });
}
