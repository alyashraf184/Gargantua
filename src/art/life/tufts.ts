import type Phaser from 'phaser';
import { VIEW } from '../../config/tuning';
import type { Planet } from '../../data/types';
import { openGround } from '../../logic/life/openGround';
import { createGlow } from '../glow';
import { DEPTH, type ArtKit, type Living, type Moment } from '../kit';
import { Random } from '../random';
import { keepBright } from '../selfLit';

/** Small things that grow on the ground. They bend when you brush past them, and in the wind. */
interface TuftLook {
  shape: 'reed' | 'fern' | 'needle' | 'kelp' | 'flower';
  /** From the foot to the tip. */
  base: string;
  tip: string;
  /** A small drop at the end of a reed. */
  bead?: string;
  height: readonly [number, number];
  blades: readonly [number, number];
  /** The way from one tuft to the next. */
  every: readonly [number, number];
  /** 0 is stiff like glass, and 1 is soft like grass. */
  flex: number;
  /** Only on the ground of the sea. */
  isWet?: true;
  glow?: number;
}

const LOOKS: Readonly<Record<Planet['terrain'], readonly TuftLook[]>> = {
  twilight: [{ shape: 'reed', base: '#4a2038', tip: '#f0a070', bead: '#ffe2a8', height: [15, 34], blades: [3, 5], every: [22, 150], flex: 0.95 }],
  ice: [{ shape: 'fern', base: '#6f8fd0', tip: '#f4fbff', height: [12, 25], blades: [2, 4], every: [36, 190], flex: 0.5 }],
  storm: [{ shape: 'reed', base: '#1d4a48', tip: '#bfeed6', height: [15, 38], blades: [4, 7], every: [20, 120], flex: 1.25 }],
  deep: [
    { shape: 'kelp', base: '#123a58', tip: '#8fe0d8', bead: '#c8fff4', height: [36, 86], blades: [2, 4], every: [34, 170], flex: 0.85, isWet: true, glow: 0x8ff6e6 },
    { shape: 'fern', base: '#7fa8c8', tip: '#ffffff', height: [10, 20], blades: [2, 3], every: [60, 240], flex: 0.4 },
  ],
  bare: [{ shape: 'needle', base: '#6b3a32', tip: '#ffeed6', height: [8, 20], blades: [3, 5], every: [50, 240], flex: 0.14 }],
  // Real volcanoes spin threads of golden glass. People call them the hair of the goddess Pele.
  lava: [{ shape: 'needle', base: '#4a1c14', tip: '#ffcf7a', height: [10, 26], blades: [5, 8], every: [44, 210], flex: 0.6 }],
  // Flowers of frost grow on real sea ice, too.
  floes: [{ shape: 'flower', base: '#8fd0d4', tip: '#ffffff', height: [9, 15], blades: [1, 3], every: [26, 150], flex: 0.24 }],
  ash: [{ shape: 'flower', base: '#a8742a', tip: '#ffe27a', height: [9, 16], blades: [1, 3], every: [30, 170], flex: 0.24 }],
  blue: [{ shape: 'reed', base: '#2456b8', tip: '#f4fcff', bead: '#ffd08a', height: [14, 28], blades: [2, 4], every: [18, 70], flex: 1.1 }],
};

/** You touch a tuft that is closer than this. */
const TOUCH = { x: 21, y: 52 };
/** How far it may bend, in radians. */
const MOST = 1.15;
/** Every so many tufts, one grows in front of the path. That makes the world deep. */
const IN_FRONT = 0.24;
/** Two sounds never come closer together than this, in seconds. */
const QUIET = 0.09;
/** Painted in so many versions, and used again and again. */
const VERSIONS = 5;

interface Blade {
  image: Phaser.GameObjects.Image;
  light: Phaser.GameObjects.Image | undefined;
  lean: number;
  /** Softer blades bend farther. */
  soft: number;
  height: number;
  dx: number;
}

interface Tuft {
  x: number;
  y: number;
  flex: number;
  isWet: boolean;
  blades: Blade[];
  angle: number;
  speed: number;
  phase: number;
  /** On which side of it the explorer was a moment ago. */
  side: number;
  isTouched: boolean;
}

export class Tufts implements Living {
  private readonly tufts: Tuft[] = [];
  private sinceSound = 1;

  /** @param onBrush somebody walked through one. How strong that was runs from 0 to 1. */
  constructor(
    private readonly kit: ArtKit,
    busy: readonly number[],
    private readonly onBrush: (x: number, strength: number, isStiff: boolean) => void,
  ) {
    for (const look of LOOKS[kit.planet.terrain]) this.plant(look, busy);
  }

  update({ seconds, time, scrollX, back, gust, explorer, fright }: Moment): void {
    const isStill = this.kit.isStill();
    const step = Math.min(seconds, 1 / 30);
    this.sinceSound += seconds;
    const room = 60 + (VIEW.width / 2) * back;
    const { vx = 0 } = explorer;
    for (const tuft of this.tufts) {
      const isSeen = tuft.x > scrollX - room && tuft.x < scrollX + VIEW.width + room;
      for (const { image, light } of tuft.blades) {
        image.setVisible(isSeen);
        light?.setVisible(isSeen);
      }
      if (!isSeen) continue;
      const { flex, phase } = tuft;
      const sway = isStill ? 0 : Math.sin(time * (tuft.isWet ? 0.8 : 1.5) + phase) * (tuft.isWet ? 0.16 : 0.05) * Math.min(1, flex * 1.4);
      const wind = tuft.isWet ? 0 : gust * 0.55 * flex;
      let push = 0;
      const dx = tuft.x - explorer.x;
      const isClose = Math.abs(dx) < TOUCH.x && explorer.y > tuft.y - TOUCH.y && explorer.y < tuft.y + 24;
      if (isClose && !isStill) {
        // It is pushed away to the outside, and dragged along by whoever runs through.
        const near = 1 - Math.abs(dx) / TOUCH.x;
        push = (Math.sign(dx || 1) * 0.55 + (vx / 260) * 1.1) * near * Math.max(0.16, flex);
        const side = Math.sign(dx);
        const isCrossed = !tuft.isTouched || side !== tuft.side;
        if (isCrossed && Math.abs(vx) > 50 && this.sinceSound > QUIET) {
          this.sinceSound = 0;
          this.onBrush(tuft.x, Math.min(1, Math.abs(vx) / 260), flex < 0.7);
        }
        tuft.side = side;
      }
      tuft.isTouched = isClose;
      if (fright && !isStill) {
        const away = tuft.x - fright.x;
        const far = Math.hypot(away, tuft.y - fright.y);
        if (far < fright.reach) tuft.speed += Math.sign(away || 1) * (1 - far / fright.reach) * 11 * Math.max(0.2, flex);
      }
      const goal = sway + wind + push * 1.5;
      // A stiff one trembles quickly, and a soft one swings back slowly.
      const pull = 60 + (1 - Math.min(1, flex)) * 240;
      tuft.speed += ((goal - tuft.angle) * pull - tuft.speed * (tuft.isWet ? 5 : 6.5)) * step;
      tuft.angle = Math.max(-MOST, Math.min(MOST, tuft.angle + tuft.speed * step));
      for (const { image, light, lean, soft, height, dx: from } of tuft.blades) {
        const angle = lean + tuft.angle * soft;
        image.setRotation(angle);
        light?.setPosition(tuft.x + from + Math.sin(angle) * height, image.y - Math.cos(angle) * height);
      }
    }
  }

  private plant(look: TuftLook, busy: readonly number[]): void {
    const { kit } = this;
    const { planet, terrain, scene, stage, pictures } = kit;
    const random = new Random(`${planet.id} tufts ${look.shape}`);
    const ground = openGround(planet, terrain, busy, look.isWet, 0.5);
    const versions = Array.from({ length: VERSIONS }, (_, i) => {
      const height = look.height[0] + ((look.height[1] - look.height[0]) * (i + 0.5)) / VERSIONS;
      const width = look.shape === 'flower' ? height * 2.4 : look.shape === 'fern' ? height * 0.9 : 18;
      const name = pictures.paint(width, height + 6, (pen) => {
        pen.translate(width / 2, height + 4);
        paintBlade(pen, look, height, random);
      });
      return { name, height };
    });
    for (let x = 80; x < terrain.width - 60; x += random.between(...look.every)) {
      if (!ground.isOpen(x)) continue;
      const y = ground.groundY(x);
      const isInFront = random.chance(IN_FRONT);
      const usual = isInFront ? DEPTH.explorer + 2 : DEPTH.onLand + 1;
      const depth = look.glow === undefined ? usual : DEPTH.glowing;
      const count = Math.round(random.between(...look.blades));
      const blades = Array.from({ length: count }, (_, i): Blade => {
        const { name, height } = random.pick(versions);
        const size = random.between(0.8, 1.15) * (isInFront ? 0.85 : 1);
        const dx = (i - (count - 1) / 2) * random.between(2.4, 4.4);
        const image = scene.add
          .image(x + dx, y + 2, name)
          .setOrigin(0.5, 1 - 2 / (height + 6))
          .setScale(random.chance(0.5) ? size : -size, size);
        stage.addPainted(image, depth);
        let light: Phaser.GameObjects.Image | undefined;
        if (look.glow !== undefined) {
          keepBright(image);
          light = stage.addPainted(createGlow(scene, look.glow).setDisplaySize(26, 26).setAlpha(0.45), depth);
        }
        return { image, light, lean: (i - (count - 1) / 2) * 0.13 + random.between(-0.07, 0.07), soft: random.between(0.72, 1.2), height: height * size, dx };
      });
      this.tufts.push({
        x,
        y,
        flex: look.flex,
        isWet: look.isWet ?? false,
        blades,
        angle: 0,
        speed: 0,
        phase: x * 0.013,
        side: 0,
        isTouched: false,
      });
    }
  }
}

/** Draws one blade. It stands on (0, 0) and grows upward. */
function paintBlade(pen: CanvasRenderingContext2D, { shape, base, tip, bead }: TuftLook, height: number, random: Random): void {
  const fill = pen.createLinearGradient(0, 0, 0, -height);
  fill.addColorStop(0, base);
  fill.addColorStop(1, tip);
  pen.fillStyle = fill;
  pen.strokeStyle = fill;
  pen.lineCap = 'round';
  pen.lineJoin = 'round';
  const bend = random.between(1.5, 4.5);
  switch (shape) {
    case 'reed':
    case 'kelp': {
      const wide = shape === 'kelp' ? 2.6 : 1.4;
      pen.beginPath();
      pen.moveTo(-wide, 0);
      pen.quadraticCurveTo(-wide * 0.8 - bend * 0.4, -height * 0.5, bend, -height + 1);
      pen.quadraticCurveTo(wide * 0.9 - bend * 0.2, -height * 0.5, wide, 0);
      pen.fill();
      if (!bead) return;
      pen.fillStyle = bead;
      pen.beginPath();
      pen.ellipse(bend, -height + 1, 1.7, 2.3, 0.3, 0, Math.PI * 2);
      pen.fill();
      return;
    }
    case 'needle':
      pen.beginPath();
      pen.moveTo(-1.3, 0);
      pen.lineTo(bend * 0.4, -height);
      pen.lineTo(1.3, 0);
      pen.fill();
      pen.globalAlpha = 0.75;
      pen.lineWidth = 0.7;
      pen.strokeStyle = tip;
      pen.beginPath();
      pen.moveTo(0.4, -height * 0.2);
      pen.lineTo(bend * 0.4, -height + 1);
      pen.stroke();
      return;
    case 'fern': {
      pen.lineWidth = 1.2;
      pen.beginPath();
      pen.moveTo(0, 0);
      pen.lineTo(0, -height);
      const leaves = Math.max(3, Math.round(height / 5));
      for (let i = 1; i <= leaves; i++) {
        const y = -(height * i) / (leaves + 0.7);
        const long = height * 0.34 * (1 - i / (leaves + 1.6));
        for (const side of [-1, 1]) {
          pen.moveTo(0, y);
          pen.lineTo(side * long, y - long * 0.72);
        }
      }
      pen.stroke();
      return;
    }
    case 'flower':
      for (let i = 0; i < 7; i++) {
        const angle = -1.25 + (i / 6) * 2.5;
        const long = height * (0.72 + 0.28 * Math.cos(angle)) * (i % 2 ? 0.8 : 1);
        pen.save();
        pen.rotate(angle);
        pen.beginPath();
        pen.moveTo(0, 0);
        pen.quadraticCurveTo(-2.4, -long * 0.6, 0, -long);
        pen.quadraticCurveTo(2.4, -long * 0.6, 0, 0);
        pen.fill();
        pen.restore();
      }
  }
}
