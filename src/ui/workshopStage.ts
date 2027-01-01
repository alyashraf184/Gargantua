import { drawAstronaut, suitWith, WIRE_SUIT, type AstronautColors, type Pose } from '../art/astronaut';
import { css, rgb } from '../art/color';
import { scarfInWind } from '../art/scarfWave';
import { paintHull } from '../art/shipParts/hull';
import { NOZZLE_Y, PICTURES, WINDOW } from '../art/shipParts/shape';
import { paintWindow } from '../art/shipParts/window';
import type { Scarf } from '../data/scarves';
import type { UpgradeId } from '../data/upgrades';
import { clamp01, ramp } from '../logic/ease';
import { el } from './dom';

/** The size of the stage, and how many dots each of its pixels gets. */
const SIZE = { width: 250, height: 580 };
const DOTS = 2;
/** Where the feet of the explorer are, and how big they are painted. */
const FLOOR = { x: SIZE.width / 2, y: SIZE.height - 118 };
const FIGURE = 2.75;
/** Where the backpack sits, in the numbers of the astronaut. */
const PACK = { x: -13, y: -17 };
const CHEER_SECONDS = 1.5;

const TEAL = rgb('#5fdcc8');
const PALE = rgb('#bdfff2');
const FIRE = rgb('#ff9a4a');
const HEART = 'M0 12C-16 1-13-11-5-11-2-11 0-9 0-6 0-9 2-11 5-11 13-11 16 1 0 12Z';

type Pen = CanvasRenderingContext2D;

interface Spark {
  x: number;
  y: number;
  vx: number;
  vy: number;
  age: number;
  color: string;
}

const NOTHING: Omit<Pose, 'time' | 'scarf'> = {
  step: 0,
  pace: 0,
  air: 0,
  fall: 0,
  squash: 0,
  weight: 0.1,
  scan: 0,
  rest: 0,
  swim: 0,
  tilt: 0,
  wings: 0,
};

/**
 * A small stage in the workshop. Your explorer stands on it and shows what an upgrade
 * does as soon as you point at it, and how a scarf would look on you.
 */
export class WorkshopStage {
  private readonly canvas = el('canvas', {});
  readonly element = el('div', { className: 'workshop__stage', attributes: { 'aria-hidden': 'true' } }, this.canvas);
  private readonly pen: Pen;
  private readonly backdrop: HTMLCanvasElement;
  /** Painted once, as soon as somebody wants to see it. */
  private hull: HTMLCanvasElement | undefined;
  private readonly heart = new Path2D(HEART);
  private readonly sparks: Spark[] = [];
  private scarf: Scarf;
  private shown: UpgradeId | undefined;
  /** Seconds since this trick began, and since something was built. */
  private shownFor = 0;
  private cheeredFor = Infinity;
  /** How far away from the usual pose, from 0 to 1. So every change is soft. */
  private readonly levels: Record<UpgradeId, number> = {
    jetpack: 0,
    'heat-shield': 0,
    'air-tank': 0,
    'strong-pulse': 0,
    battery: 0,
    'extra-heart': 0,
    'another-heart': 0,
    'ship-armor': 0,
  };
  private time = 0;
  private last = 0;
  private frame = 0;

  constructor(
    scarf: Scarf,
    private readonly isStill: () => boolean,
  ) {
    this.scarf = scarf;
    this.canvas.width = SIZE.width * DOTS;
    this.canvas.height = SIZE.height * DOTS;
    this.pen = this.canvas.getContext('2d')!;
    this.backdrop = paintBackdrop();
    this.frame = requestAnimationFrame(this.run);
  }

  /** @param upgrade undefined to just stand there */
  show(upgrade: UpgradeId | undefined): void {
    if (upgrade === this.shown) return;
    this.shown = upgrade;
    this.shownFor = 0;
  }

  wear(scarf: Scarf): void {
    this.scarf = scarf;
  }

  /** Something new was built. */
  celebrate(): void {
    this.cheeredFor = 0;
    for (let i = 0; i < 26; i++) {
      const angle = Math.random() * Math.PI * 2;
      const speed = 70 + Math.random() * 150;
      this.sparks.push({
        x: FLOOR.x,
        y: FLOOR.y - 100,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - 60,
        age: Math.random() * 0.15,
        color: ['#ffe2a0', '#bdfff2', '#ffb27a', '#fff8ec'][i % 4],
      });
    }
  }

  destroy(): void {
    cancelAnimationFrame(this.frame);
  }

  private readonly run = (now: number): void => {
    this.frame = requestAnimationFrame(this.run);
    const seconds = Math.min(0.05, (now - (this.last || now)) / 1000);
    this.last = now;
    if (!this.isStill()) this.time += seconds;
    this.shownFor += seconds;
    this.cheeredFor += seconds;
    for (const id of Object.keys(this.levels) as UpgradeId[]) {
      const goal = id === this.shown ? 1 : 0;
      this.levels[id] += (goal - this.levels[id]) * (this.isStill() ? 1 : 1 - Math.exp(-6 * seconds));
    }
    this.draw(seconds);
  };

  private draw(seconds: number): void {
    const { pen, levels, time } = this;
    pen.setTransform(DOTS, 0, 0, DOTS, 0, 0);
    pen.clearRect(0, 0, SIZE.width, SIZE.height);
    pen.drawImage(this.backdrop, 0, 0, SIZE.width, SIZE.height);
    this.drawDust();
    const jet = levels.jetpack;
    const water = levels['air-tank'];
    const ship = levels['ship-armor'];
    if (levels['heat-shield'] > 0.01) this.drawHeat(levels['heat-shield']);
    if (water > 0.01) this.drawWater(water);
    const lift = jet * (78 + Math.sin(time * 2.4) * 9) + water * (96 + Math.sin(time * 1.5) * 10);
    this.drawShadow(1 - clamp01(lift / 130), 1 - ship);
    if (levels['strong-pulse'] > 0.01) this.drawPulse(levels['strong-pulse']);
    if (ship > 0.01) this.drawShip(ship);
    if (ship < 0.99) {
      pen.save();
      pen.globalAlpha = 1 - ship;
      pen.translate(FLOOR.x + jet * Math.sin(time * 1.1) * 8, FLOOR.y - lift);
      pen.scale(FIGURE, FIGURE);
      if (jet > 0.05) this.drawJets(jet);
      this.drawFigure();
      pen.restore();
    }
    const hearts = Math.max(levels['extra-heart'], levels['another-heart']);
    if (hearts > 0.01) this.drawHearts(hearts, levels['another-heart'] > levels['extra-heart'] ? 2 : 1);
    this.drawSparks(seconds);
  }

  private drawFigure(): void {
    const { pen, levels, time, shownFor, cheeredFor } = this;
    const water = levels['air-tank'];
    const beat = (time % 1.5) / 1.5;
    const joy = clamp01(Math.min(cheeredFor / 0.15, (CHEER_SECONDS - cheeredFor) / 0.3));
    const love = Math.max(levels['extra-heart'], levels['another-heart']) * 0.55;
    const pose: Pose = {
      ...NOTHING,
      air: levels.jetpack,
      fall: -0.4 * levels.jetpack,
      swim: water,
      step: water > 0.02 ? (time * 0.55) % 1 : 0,
      pace: water,
      tilt: water * 1.15,
      squash: levels['strong-pulse'] * Math.max(0, 1 - beat * 7) * 0.5,
      scan: levels.battery * 0.9,
      cheer: Math.max(joy, love),
      time,
      scarf: scarfInWind(time, 1, 0, 1 + levels.jetpack * 0.8),
    };
    const draw = (colors: AstronautColors): void => drawAstronaut(pen, pose, colors);
    const { battery } = levels;
    if (battery < 0.02) return draw(suitWith(this.scarf));
    // A line of light wanders down and up again. Below it, you see the truth.
    const line = -92 + 96 * (0.5 - 0.5 * Math.cos(shownFor * 1.7)) * battery;
    const half = (from: number, to: number, colors: AstronautColors): void => {
      pen.save();
      pen.beginPath();
      pen.rect(-70, from, 140, to - from);
      pen.clip();
      draw(colors);
      pen.restore();
    };
    half(-110, line, WIRE_SUIT);
    half(line, 30, suitWith(this.scarf));
    pen.save();
    pen.globalCompositeOperation = 'lighter';
    const light = pen.createLinearGradient(-44, 0, 44, 0);
    light.addColorStop(0, css(TEAL, 0));
    light.addColorStop(0.5, css(PALE, 0.95 * battery));
    light.addColorStop(1, css(TEAL, 0));
    pen.fillStyle = light;
    pen.fillRect(-44, line - 0.7, 88, 1.4);
    pen.restore();
  }

  private drawJets(level: number): void {
    const { pen, time } = this;
    for (const [offset, phase] of [[-2.6, 0], [2.6, 1.7]] as const) {
      const length = (17 + Math.sin(time * 31 + phase) * 3.4 + Math.sin(time * 19 + phase) * 2) * level;
      drawFlame(pen, PACK.x + offset, PACK.y, 4.6, length, 1);
    }
  }

  /** Warm waves come up from below, and a thin shell keeps them away. */
  private drawHeat(level: number): void {
    const { pen, time } = this;
    pen.save();
    pen.globalCompositeOperation = 'lighter';
    const glow = pen.createLinearGradient(0, SIZE.height, 0, SIZE.height * 0.35);
    glow.addColorStop(0, css(rgb('#ff6a2a'), 0.55 * level));
    glow.addColorStop(1, css(rgb('#ff6a2a'), 0));
    pen.fillStyle = glow;
    pen.fillRect(0, 0, SIZE.width, SIZE.height);
    pen.lineWidth = 1.6;
    for (let i = 0; i < 9; i++) {
      const t = (time * 0.32 + i / 9) % 1;
      const x = 24 + ((i * 53) % (SIZE.width - 48));
      pen.strokeStyle = css(FIRE, 0.4 * level * Math.sin(t * Math.PI));
      pen.beginPath();
      for (let k = 0; k <= 10; k++) {
        const y = SIZE.height - 60 - t * 330 - k * 6;
        const wave = x + Math.sin(k * 0.8 + time * 3 + i) * 4;
        if (k === 0) pen.moveTo(wave, y);
        else pen.lineTo(wave, y);
      }
      pen.stroke();
    }
    const shell = 1 + 0.02 * Math.sin(time * 4);
    pen.strokeStyle = css(PALE, 0.75 * level);
    pen.lineWidth = 2;
    pen.beginPath();
    pen.ellipse(FLOOR.x, FLOOR.y - 112, 94 * shell, 136 * shell, 0, 0, Math.PI * 2);
    pen.stroke();
    const inside = pen.createRadialGradient(FLOOR.x, FLOOR.y - 112, 46, FLOOR.x, FLOOR.y - 112, 136);
    inside.addColorStop(0, css(TEAL, 0));
    inside.addColorStop(1, css(TEAL, 0.24 * level));
    pen.fillStyle = inside;
    pen.fill();
    pen.restore();
  }

  private drawWater(level: number): void {
    const { pen, time } = this;
    pen.save();
    const water = pen.createLinearGradient(0, 40, 0, SIZE.height);
    water.addColorStop(0, `rgba(48, 130, 150, ${0.42 * level})`);
    water.addColorStop(1, `rgba(16, 48, 84, ${0.62 * level})`);
    pen.fillStyle = water;
    pen.fillRect(0, 0, SIZE.width, SIZE.height);
    pen.strokeStyle = css(PALE, 0.8 * level);
    pen.lineWidth = 1.4;
    for (let i = 0; i < 12; i++) {
      const t = (time * (0.2 + (i % 3) * 0.05) + i * 0.37) % 1;
      const x = FLOOR.x + 34 + Math.sin(i * 2.4 + time * 1.4) * 10 + (i % 4) * 7 - 12;
      pen.beginPath();
      pen.arc(x, FLOOR.y - 150 - t * 260, 1.6 + (i % 3) * 1.5 + t * 2, 0, Math.PI * 2);
      pen.stroke();
    }
    pen.restore();
  }

  private drawPulse(level: number): void {
    const { pen, time } = this;
    pen.save();
    pen.globalCompositeOperation = 'lighter';
    for (const delay of [0, 0.12]) {
      const t = ((time - delay * 1.5) % 1.5) / 1.5;
      if (t < 0) continue;
      const radius = 24 + (1 - (1 - t) ** 2.6) * 150;
      pen.strokeStyle = css(delay ? PALE : TEAL, (1 - t) ** 1.4 * 0.9 * level);
      pen.lineWidth = (delay ? 1.6 : 4.5) * (1 - t) + 0.6;
      pen.beginPath();
      pen.arc(FLOOR.x, FLOOR.y - 98, radius, 0, Math.PI * 2);
      pen.stroke();
    }
    pen.restore();
  }

  /** The ship itself takes the stage, and pebbles bounce off its new plates. */
  private drawShip(level: number): void {
    const { pen, time } = this;
    pen.save();
    pen.globalAlpha = level;
    pen.translate(FLOOR.x, FLOOR.y - 118 + Math.sin(time * 1.6) * 6 + (1 - level) * 40);
    pen.rotate(Math.sin(time * 0.9) * 0.05);
    pen.scale(1.75, 1.75);
    drawFlame(pen, 0, NOZZLE_Y - 4, 13, 34 + Math.sin(time * 27) * 3, level);
    const { width, height, originX, originY } = PICTURES.hull;
    pen.drawImage((this.hull ??= paintShip()), -originX, -originY, width, height);
    pen.restore();
    pen.save();
    pen.globalCompositeOperation = 'lighter';
    for (let i = 0; i < 3; i++) {
      const t = (time * 0.62 + i / 3) % 1;
      const angle = -0.5 - i * 1.05;
      const away = Math.abs(t - 0.5) * 2;
      const at = 82 + away * 90;
      const turn = t < 0.5 ? angle : angle - (t - 0.5) * 1.3;
      const [x, y] = [FLOOR.x + Math.cos(turn) * at, FLOOR.y - 118 + Math.sin(turn) * at];
      pen.fillStyle = `rgba(200, 176, 160, ${level * (1 - away * 0.6)})`;
      pen.beginPath();
      pen.arc(x, y, 4.2, 0, Math.PI * 2);
      pen.fill();
      const hit = 1 - Math.min(1, Math.abs(t - 0.52) * 9);
      if (hit <= 0) continue;
      pen.strokeStyle = css(PALE, hit * level);
      pen.lineWidth = 3;
      pen.beginPath();
      pen.arc(FLOOR.x, FLOOR.y - 118, 78, angle - 0.34, angle + 0.34);
      pen.stroke();
    }
    pen.restore();
  }

  private drawHearts(level: number, count: number): void {
    const { pen, time, heart } = this;
    for (let i = 0; i < 5; i++) {
      const t = (time * 0.38 + i / 5) % 1;
      const x = FLOOR.x + Math.sin(i * 2.6 + t * 3) * (26 + i * 9);
      pen.save();
      pen.globalAlpha = Math.sin(t * Math.PI) * level * 0.85;
      pen.translate(x, FLOOR.y - 150 - t * 190);
      pen.scale(0.5 + (i % 2) * 0.25, 0.5 + (i % 2) * 0.25);
      pen.fillStyle = i % 2 ? '#d9485f' : '#ff9d9c';
      pen.fill(heart);
      pen.restore();
    }
    // The new one beats in front of the chest: ba-dum, ba-dum.
    const phase = (time * 1.15) % 1;
    const beat = Math.exp(-(((phase - 0.08) / 0.07) ** 2)) + 0.6 * Math.exp(-(((phase - 0.3) / 0.08) ** 2));
    for (let i = 0; i < count; i++) {
      pen.save();
      pen.globalAlpha = level;
      pen.translate(FLOOR.x + 8 + (i - (count - 1) / 2) * 34, FLOOR.y - 76);
      const size = (1.35 + beat * 0.3) * (count > 1 ? 0.85 : 1);
      pen.scale(size, size);
      pen.shadowColor = 'rgba(255, 110, 120, 0.9)';
      pen.shadowBlur = 16 * DOTS;
      pen.fillStyle = '#d9485f';
      pen.fill(heart);
      pen.shadowBlur = 0;
      pen.scale(0.52, 0.52);
      pen.fillStyle = '#ffc6b4';
      pen.fill(heart);
      pen.restore();
    }
  }

  private drawShadow(size: number, solid: number): void {
    const { pen } = this;
    pen.save();
    pen.globalAlpha = 0.5 * size * solid;
    pen.fillStyle = '#05030a';
    pen.beginPath();
    pen.ellipse(FLOOR.x, FLOOR.y + 1, 18 + 26 * size, 4 + 3 * size, 0, 0, Math.PI * 2);
    pen.fill();
    pen.restore();
  }

  /** Dust in the light of the lamp. */
  private drawDust(): void {
    const { pen, time } = this;
    pen.save();
    pen.globalCompositeOperation = 'lighter';
    for (let i = 0; i < 16; i++) {
      const t = (time * 0.03 * (1 + (i % 4) * 0.3) + i * 0.618) % 1;
      const x = FLOOR.x + Math.sin(i * 7.1 + time * 0.22) * (30 + (i % 5) * 16);
      pen.fillStyle = `rgba(255, 226, 180, ${0.34 * Math.sin(t * Math.PI)})`;
      pen.beginPath();
      pen.arc(x, SIZE.height - 120 - t * 380, 0.7 + (i % 3) * 0.45, 0, Math.PI * 2);
      pen.fill();
    }
    pen.restore();
  }

  private drawSparks(seconds: number): void {
    const { pen, sparks } = this;
    pen.save();
    pen.globalCompositeOperation = 'lighter';
    for (const spark of sparks) {
      spark.age += seconds;
      spark.vy += 190 * seconds;
      spark.x += spark.vx * seconds;
      spark.y += spark.vy * seconds;
      pen.globalAlpha = 1 - ramp(spark.age, 0.5, 1.1);
      pen.fillStyle = spark.color;
      pen.beginPath();
      pen.arc(spark.x, spark.y, 2.3, 0, Math.PI * 2);
      pen.fill();
    }
    pen.restore();
    while (sparks.length > 0 && sparks[0].age > 1.3) sparks.shift();
  }
}

/** Two flames inside of each other, pointing down from this place. */
function drawFlame(pen: Pen, x: number, y: number, width: number, length: number, solid: number): void {
  pen.save();
  pen.globalCompositeOperation = 'lighter';
  for (const [wide, long, color] of [[1, 1, css(FIRE, 0.75 * solid)], [0.56, 0.62, `rgba(255, 236, 190, ${0.95 * solid})`]] as const) {
    const [half, tip] = [(width * wide) / 2, y + length * long];
    pen.fillStyle = color;
    pen.beginPath();
    pen.moveTo(x - half, y);
    pen.quadraticCurveTo(x - half * 1.1, y + (tip - y) * 0.5, x, tip);
    pen.quadraticCurveTo(x + half * 1.1, y + (tip - y) * 0.5, x + half, y);
    pen.fill();
  }
  pen.restore();
}

function paintShip(): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  const { width, height, originX, originY } = PICTURES.hull;
  const sharp = 4;
  canvas.width = width * sharp;
  canvas.height = height * sharp;
  const pen = canvas.getContext('2d')!;
  pen.scale(sharp, sharp);
  pen.translate(originX, originY);
  paintHull(pen);
  pen.translate(WINDOW.x, WINDOW.y);
  paintWindow(pen, true);
  return canvas;
}

/** The inside of the ship: a round window with stars, a lamp, and a platform of polished stone. */
function paintBackdrop(): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  canvas.width = SIZE.width * DOTS;
  canvas.height = SIZE.height * DOTS;
  const pen = canvas.getContext('2d')!;
  pen.scale(DOTS, DOTS);
  const { width, height } = SIZE;
  const wall = pen.createLinearGradient(0, 0, 0, height);
  wall.addColorStop(0, '#1b1330');
  wall.addColorStop(0.7, '#2a1a38');
  wall.addColorStop(1, '#150d22');
  pen.fillStyle = wall;
  pen.fillRect(0, 0, width, height);

  // Bent panels, like the inside of a round hull.
  pen.lineWidth = 1;
  for (let i = 0; i < 9; i++) {
    pen.strokeStyle = `rgba(248, 225, 200, ${0.035 + (i % 3 === 0 ? 0.05 : 0)})`;
    pen.beginPath();
    pen.ellipse(width / 2, 210, 96 + i * 26, 104 + i * 34, 0, 0, Math.PI * 2);
    pen.stroke();
  }

  const glass = { x: width / 2, y: 208, radius: 90 };
  pen.save();
  pen.beginPath();
  pen.arc(glass.x, glass.y, glass.radius, 0, Math.PI * 2);
  pen.clip();
  const space = pen.createRadialGradient(glass.x + 30, glass.y + 46, 8, glass.x, glass.y, glass.radius);
  space.addColorStop(0, '#4a2346');
  space.addColorStop(0.5, '#1d1230');
  space.addColorStop(1, '#0a0714');
  pen.fillStyle = space;
  pen.fillRect(0, 0, width, height);
  for (let i = 0; i < 90; i++) {
    const [a, b] = [(i * 0.618034) % 1, (i * 0.754878) % 1];
    pen.fillStyle = `rgba(255, 244, 226, ${0.25 + ((i * 0.37) % 1) * 0.65})`;
    pen.beginPath();
    pen.arc(glass.x + (a * 2 - 1) * glass.radius, glass.y + (b * 2 - 1) * glass.radius, 0.4 + ((i * 0.29) % 1) * 0.8, 0, Math.PI * 2);
    pen.fill();
  }
  pen.restore();
  for (const [radius, line, color] of [[93, 8, '#6d4a5c'], [93, 4.6, '#c98f77'], [97.6, 1.2, 'rgba(255, 220, 190, 0.7)'], [88.6, 1, '#1a1026']] as const) {
    pen.strokeStyle = color;
    pen.lineWidth = line;
    pen.beginPath();
    pen.arc(glass.x, glass.y, radius, 0, Math.PI * 2);
    pen.stroke();
  }

  // The lamp above throws a cone of warm light.
  const cone = pen.createLinearGradient(0, 0, 0, height);
  cone.addColorStop(0, 'rgba(255, 214, 160, 0.34)');
  cone.addColorStop(1, 'rgba(255, 214, 160, 0.05)');
  pen.fillStyle = cone;
  pen.beginPath();
  pen.moveTo(width / 2 - 22, 0);
  pen.lineTo(width / 2 + 22, 0);
  pen.lineTo(width / 2 + 100, FLOOR.y);
  pen.lineTo(width / 2 - 100, FLOOR.y);
  pen.fill();

  // Rings of agate, seen at a slant.
  const rings: [number, string][] = [
    [104, '#150d22'],
    [100, '#7a4256'],
    [92, '#2c1a38'],
    [86, '#b8765f'],
    [79, '#3a2140'],
    [64, '#8f5160'],
    [58, '#2f1c3b'],
    [36, '#c98f77'],
    [32, '#462848'],
  ];
  pen.fillStyle = '#0e0818';
  pen.beginPath();
  pen.ellipse(FLOOR.x, FLOOR.y + 13, 104, 25, 0, 0, Math.PI * 2);
  pen.fill();
  for (const [radius, color] of rings) {
    pen.fillStyle = color;
    pen.beginPath();
    pen.ellipse(FLOOR.x, FLOOR.y + 3, radius, radius * 0.235, 0, 0, Math.PI * 2);
    pen.fill();
  }
  const shine = pen.createRadialGradient(FLOOR.x, FLOOR.y, 4, FLOOR.x, FLOOR.y, 96);
  shine.addColorStop(0, 'rgba(255, 224, 180, 0.4)');
  shine.addColorStop(1, 'rgba(255, 224, 180, 0)');
  pen.fillStyle = shine;
  pen.fillRect(0, FLOOR.y - 30, width, 70);
  return canvas;
}
