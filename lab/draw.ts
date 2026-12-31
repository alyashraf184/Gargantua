import type { Block, Level } from './level';
import { spotAt, type Point, type Rail } from './rails';
import type { FlipRun, World } from './run';
import { BODY, FLIP, JELLY, MOTH, THEORY } from './tuning';

/** Plain shapes only. But the colors already tell the rules: gold is measured, blue is a theory, purple is a dream. */
const COLOR = {
  measured: '#ffd27a',
  theory: '#8fd0ff',
  imagined: '#a678ea',
  ghost: '#cdbdff',
  moth: '#ff6a55',
  jelly: '#ff93b8',
  scarf: '#5fe0c8',
  ink: '#f8f1e7',
} as const;

/** The picture is always this high, in pixels of the level. */
const VIEW_HEIGHT = 760;
/** Whoever is very fast sees this much more. */
const WIDER = 0.13;
const SPARKS = 260;
/** A trail of yourself, while you are faster than your legs. */
const TRAIL_SECONDS = 0.2;

interface Spark extends Point {
  vx: number;
  vy: number;
  left: number;
  life: number;
  size: number;
  color: string;
}

export interface Words {
  time: string;
  best: string | undefined;
  stars: string;
  /** Shown at the end. */
  result: readonly string[] | undefined;
  /** True until somebody presses a key. */
  isWaiting: boolean;
  isMuted: boolean;
}

/** Always the same number between 0 and 1 for the same place. So a plant stays the same plant. */
const chanceAt = (x: number, salt = 0): number => {
  const it = Math.sin(x * 12.9898 + salt * 78.233) * 43758.5453;
  return it - Math.floor(it);
};

export class Picture {
  private readonly pen: CanvasRenderingContext2D;
  private scale = 1;
  /** How much of the level fits into the picture right now. */
  private width = 1280;
  private height = VIEW_HEIGHT;
  private zoom = 1;
  private readonly trail: { x: number; y: number; facing: number; age: number }[] = [];
  private readonly rings: { x: number; y: number; age: number }[] = [];
  /** An orbit pulls you in. The picture shows it as one smooth movement. */
  private readonly pull = { x: 0, y: 0 };
  private readonly camera = { x: 0, y: 0 };
  private readonly sparks: Spark[] = [];
  private readonly scarf: Point[] = Array.from({ length: 9 }, () => ({ x: 0, y: 0 }));
  /** Seconds since the last flip, and where it began. */
  private sinceFlip = 9;
  private flipFrom: Point = { x: 0, y: 0 };
  private squash = 0;
  private time = 0;
  private planetAt = 0;
  private readonly dust = Array.from({ length: 170 }, (_, i) => ({
    x: chanceAt(i, 4) * 2000,
    y: chanceAt(i, 5) * 1100,
    size: 0.7 + chanceAt(i, 6) * 1.4,
    deep: 0.06 + chanceAt(i, 7) * 0.16,
  }));

  constructor(private readonly canvas: HTMLCanvasElement) {
    this.pen = canvas.getContext('2d', { alpha: false })!;
  }

  /** The camera begins where the player is. */
  jumpTo({ x, y }: Point): void {
    Object.assign(this.camera, { x: x + 200, y: y - 90 });
    for (const point of this.scarf) Object.assign(point, { x, y: y - 34 });
  }

  flipped(at: Point): void {
    this.sinceFlip = 0;
    this.flipFrom = { x: at.x, y: at.y - BODY.height / 2 };
  }

  /** From this far away, an orbit has caught you. */
  pulled({ x, y }: Point): void {
    Object.assign(this.pull, { x, y });
  }

  /** A golden ring, for a flip in the very last moment. */
  ring({ x, y }: Point): void {
    this.rings.push({ x, y: y - BODY.height / 2, age: 0 });
  }

  /** @param strength above 0 is flat and wide, and below 0 is long and thin */
  squeeze(strength: number): void {
    this.squash = strength;
  }

  burst({ x, y }: Point, count: number, color: string, speed = 220): void {
    for (let i = 0; i < count; i++) {
      const angle = Math.random() * Math.PI * 2;
      const quick = speed * (0.35 + Math.random() * 0.8);
      const life = 0.25 + Math.random() * 0.45;
      this.sparks.push({ x, y, vx: Math.cos(angle) * quick, vy: Math.sin(angle) * quick, left: life, life, size: 2 + Math.random() * 4, color });
    }
    this.sparks.splice(0, Math.max(0, this.sparks.length - SPARKS));
  }

  draw(run: FlipRun, place: Point, seconds: number, words: Words, rival: Point | undefined): void {
    // In a hidden or folded window there is nothing to draw on.
    if (this.canvas.clientWidth === 0 || this.canvas.clientHeight === 0) return;
    this.time += seconds;
    this.sinceFlip += seconds;
    const calm = Math.exp(-seconds * 17);
    Object.assign(this.pull, { x: this.pull.x * calm, y: this.pull.y * calm });
    const at = { x: place.x + this.pull.x, y: place.y + this.pull.y };
    this.follow(run, at, seconds);
    this.fit();
    this.moveScarf(run, at, seconds);
    this.squash *= Math.exp(-seconds * 13);
    this.planetAt += seconds;
    const share = Math.min(1, this.sinceFlip / FLIP.wave);
    const other: World = run.world === 'dream' ? 'truth' : 'dream';
    if (share < 1) {
      this.drawWorld(run, other);
      const { pen } = this;
      const { x, y } = this.toScreen(this.flipFrom);
      pen.save();
      pen.beginPath();
      pen.arc(x, y, 30 + (share * (2 - share)) * this.width * 1.05, 0, Math.PI * 2);
      pen.clip();
      this.drawWorld(run, run.world);
      pen.restore();
      pen.strokeStyle = run.world === 'truth' ? COLOR.measured : COLOR.ghost;
      pen.globalAlpha = 0.7 * (1 - share);
      pen.lineWidth = 5;
      pen.beginPath();
      pen.arc(x, y, 30 + (share * (2 - share)) * this.width * 1.05, 0, Math.PI * 2);
      pen.stroke();
      pen.globalAlpha = 1;
    } else this.drawWorld(run, run.world);
    if (rival) this.drawRival(rival);
    this.drawTrail(run, at, seconds);
    this.drawSparks(seconds);
    this.drawRings(seconds);
    if (run.lostFor <= 0) this.drawPlayer(run, at);
    this.drawWords(words);
  }

  /* ---------- the camera ---------- */

  private fit(): void {
    const { canvas } = this;
    const sharpness = Math.min(2, window.devicePixelRatio || 1);
    const [width, height] = [Math.round(canvas.clientWidth * sharpness), Math.round(canvas.clientHeight * sharpness)];
    if (canvas.width !== width || canvas.height !== height) Object.assign(canvas, { width, height });
    this.scale = (height / VIEW_HEIGHT) * this.zoom;
    this.width = width / this.scale;
    this.height = height / this.scale;
    this.pen.setTransform(this.scale, 0, 0, this.scale, 0, 0);
  }

  private follow(run: FlipRun, at: Point, seconds: number): void {
    // Whoever is fast has to see far ahead. Around a star, the whole orbit has to be in the picture.
    const star = run.ride?.rail.orbit?.star;
    const isLost = run.lostFor > 0;
    const back = run.level.checkpoints[run.checkpoint];
    const wish = isLost
      ? { x: back.x + 120, y: back.y - 90 }
      : star
        ? { x: (at.x + star.x * 2) / 3, y: (at.y + star.y * 2) / 3 }
        : { x: at.x + run.facing * 60 + run.vx * 0.42, y: at.y - 80 + Math.max(-60, Math.min(170, run.vy * 0.16)) };
    const { camera } = this;
    // The way back to the last flag begins while the sparks still fly.
    camera.x += (wish.x - camera.x) * (1 - Math.exp(-seconds * (isLost ? 13 : 4.6)));
    camera.y += (wish.y - camera.y) * (1 - Math.exp(-seconds * (isLost ? 13 : 5.2)));
    const hurry = Math.max(0, Math.min(1, (Math.hypot(run.vx, run.vy) - 430) / 500));
    const zoom = 1 - WIDER * (isLost ? 0 : star ? 0.8 : hurry);
    this.zoom += (zoom - this.zoom) * (1 - Math.exp(-seconds * 2.4));
  }

  private toScreen({ x, y }: Point): Point {
    return { x: x - this.camera.x + this.width / 2, y: y - this.camera.y + this.height / 2 };
  }

  private sees(left: number, right: number): boolean {
    return right > this.camera.x - this.width / 2 - 80 && left < this.camera.x + this.width / 2 + 80;
  }

  /* ---------- the two worlds ---------- */

  private drawWorld(run: FlipRun, world: World): void {
    const { pen, camera } = this;
    if (world === 'dream') this.drawDreamSky(run);
    else this.drawTrueSky(run);
    pen.save();
    pen.translate(this.width / 2 - camera.x, this.height / 2 - camera.y);
    const { level } = run;
    if (world === 'dream') for (const block of level.blocks) if (block.kind === 'measured') this.drawPlants(block);
    this.drawSigns(level);
    for (const rail of level.rails) if (this.sees(rail.box.left, rail.box.right)) this.drawRail(rail, world);
    for (const beam of level.beams) {
      if (this.sees(beam.x, beam.x + beam.width)) this.drawBeam(beam.x, beam.width, beam.top, beam.bottom, world);
    }
    for (const block of level.blocks) if (this.sees(block.x, block.x + block.width)) this.drawBlock(run, block, world);
    for (const { x, y } of level.jellies) if (this.sees(x, x)) this.drawJelly(x, y, world);
    for (const { x, y } of level.moths) if (this.sees(x, x)) this.drawMoth(x, y, world);
    level.stars.forEach((star, index) => {
      if (!run.stars.has(index) && this.sees(star.x, star.x)) this.drawStar(star.x, star.y + Math.sin(this.time * 3 + index) * 3, 9, COLOR.ink);
    });
    level.checkpoints.forEach(({ x, y }, index) => {
      if (index > 0 && this.sees(x, x)) this.drawFlag(x, y, index <= run.checkpoint);
    });
    this.drawGoal(level.goal);
    pen.restore();
  }

  private drawDreamSky(run: FlipRun): void {
    const { pen, camera, width, height } = this;
    const sky = pen.createLinearGradient(0, 0, 0, height);
    sky.addColorStop(0, '#231437');
    sky.addColorStop(0.55, '#4c2550');
    sky.addColorStop(1, '#703647');
    pen.fillStyle = sky;
    pen.fillRect(0, 0, width, height);
    const sun = this.sun();
    pen.globalAlpha = this.sunlight(run);
    pen.fillStyle = 'rgba(255, 150, 110, 0.12)';
    for (const size of [150, 118]) this.circle(sun.x, sun.y, size);
    pen.fillStyle = '#d9785a';
    this.circle(sun.x, sun.y, 78);
    pen.globalAlpha = 1;
    [['#442049', 0.07, 470, 60], ['#371a40', 0.16, 560, 74], ['#2b1536', 0.3, 660, 80]].forEach(([color, deep, y, high]) => {
      pen.fillStyle = color as string;
      pen.beginPath();
      pen.moveTo(0, height);
      for (let x = 0; x <= width + 40; x += 40) {
        const at = (x + camera.x * (deep as number)) / 210;
        pen.lineTo(x, (y as number) - camera.y * (deep as number) * 0.5 + 160 * (deep as number) + Math.sin(at) * (high as number) * 0.6 + Math.sin(at * 2.3 + 1) * (high as number) * 0.4);
      }
      pen.lineTo(width, height);
      pen.fill();
    });
    // Something is always floating around in a dream.
    pen.fillStyle = '#ffcf9e';
    for (const { x, y, size, deep } of this.dust.slice(0, 60)) {
      const [spanX, spanY] = [width + 60, height + 60];
      const drift = { x: x + Math.sin(this.time * 0.7 + y) * 26 - camera.x * (0.25 + deep * 2), y: y - this.time * (12 + deep * 70) - camera.y * 0.3 };
      pen.globalAlpha = 0.22 + 0.2 * Math.sin(this.time * 1.6 + x);
      this.circle((((drift.x % spanX) + spanX) % spanX) - 30, (((drift.y % spanY) + spanY) % spanY) - 30, size * 1.7);
    }
    pen.globalAlpha = 1;
  }

  /** The star is real, so it is there in both worlds, in the same place. */
  private sun(): Point {
    return { x: this.width * 0.68 - this.camera.x * 0.012, y: 240 - this.camera.y * 0.05 };
  }

  /** Next to the star of an orbit, a second sun would only be confusing. */
  private sunlight({ level }: FlipRun): number {
    const away = Math.min(...level.rails.map(({ orbit }) => (orbit ? Math.abs(orbit.star.x - this.camera.x) : Infinity)));
    return Math.max(0, Math.min(1, (away - 500) / 500));
  }

  private drawTrueSky(run: FlipRun): void {
    const { pen, camera, width, height } = this;
    pen.fillStyle = '#070812';
    pen.fillRect(0, 0, width, height);
    pen.strokeStyle = 'rgba(138, 134, 216, 0.09)';
    pen.lineWidth = 1;
    pen.beginPath();
    for (let x = -((camera.x * 0.5) % 120); x < width; x += 120) this.line(x, 0, x, height);
    for (let y = -((camera.y * 0.5) % 120); y < height; y += 120) this.line(0, y, width, y);
    pen.stroke();
    pen.globalAlpha = this.sunlight(run);
    this.drawMeasuredSun();
    pen.fillStyle = COLOR.ink;
    for (const { x, y, size, deep } of this.dust) {
      pen.globalAlpha = 0.25 + deep * 2;
      const [spanX, spanY] = [width + 40, height + 40];
      this.circle((((x - camera.x * deep) % spanX) + spanX) % spanX, (((y - camera.y * deep) % spanY) + spanY) % spanY, size);
    }
    pen.globalAlpha = 1;
  }

  /** No glow and no color of evening: a plain disc, and a scale around it. */
  private drawMeasuredSun(): void {
    const { pen } = this;
    const { x, y } = this.sun();
    pen.fillStyle = '#c79a62';
    this.circle(x, y, 78);
    pen.strokeStyle = 'rgba(255, 210, 122, 0.4)';
    pen.lineWidth = 1.5;
    pen.beginPath();
    pen.arc(x, y, 102, 0, Math.PI * 2);
    for (let i = 0; i < 36; i++) {
      const angle = (i / 36) * Math.PI * 2;
      const far = i % 3 === 0 ? 118 : 109;
      this.line(x + Math.cos(angle) * 102, y + Math.sin(angle) * 102, x + Math.cos(angle) * far, y + Math.sin(angle) * far);
    }
    pen.stroke();
  }

  /** Trees that nobody ever measured. They only grow in the dream. */
  private drawPlants({ x: from, y, width }: Block): void {
    const { pen } = this;
    for (let i = 0, x = from + 34; x < from + width - 26; i++, x += 38 + chanceAt(x) * 74) {
      if (!this.sees(x - 60, x + 60)) continue;
      const sway = Math.sin(this.time * 1.3 + x * 0.02) * 5;
      const kind = chanceAt(x, 1);
      if (kind < 0.42) {
        pen.strokeStyle = '#7d4377';
        pen.lineWidth = 3;
        pen.beginPath();
        for (const [lean, high] of [[-9, 17], [-2, 27], [6, 20]]) {
          pen.moveTo(x + lean * 0.4, y);
          pen.quadraticCurveTo(x + lean * 0.5, y - high * 0.6, x + lean + sway * 0.8, y - high);
        }
        pen.stroke();
        continue;
      }
      const high = 62 + chanceAt(x, 2) * 118;
      const top = { x: x + sway, y: y - high };
      pen.strokeStyle = '#4a2549';
      pen.lineWidth = 5;
      pen.beginPath();
      pen.moveTo(x, y);
      pen.quadraticCurveTo(x, y - high * 0.5, top.x, top.y);
      pen.stroke();
      const size = 18 + chanceAt(x, 3) * 22;
      pen.fillStyle = kind < 0.72 ? '#84416f' : '#96505f';
      this.circle(top.x, top.y, size);
      this.circle(top.x - size * 0.75, top.y + size * 0.42, size * 0.68);
      this.circle(top.x + size * 0.78, top.y + size * 0.36, size * 0.62);
      // Small lights hang in the leaves.
      pen.fillStyle = '#ffc98a';
      pen.globalAlpha = 0.55 + 0.35 * Math.sin(this.time * 2.2 + x);
      this.circle(top.x - size * 0.6, top.y + size * 0.7, 3);
      this.circle(top.x + size * 0.5, top.y + size * 0.1, 2.6);
      pen.globalAlpha = 1;
    }
  }

  /* ---------- the ground ---------- */

  private drawBlock(run: FlipRun, block: Block, world: World): void {
    const { pen } = this;
    const { kind, x, y, width, height, isThin } = block;
    if (kind === 'measured') {
      pen.fillStyle = world === 'dream' ? '#3b2a45' : '#14141f';
      pen.fillRect(x, y, width, height);
      pen.fillStyle = COLOR.measured;
      pen.fillRect(x, y, width, 5);
      if (world === 'dream') return;
      // Somebody has really measured this ground.
      pen.globalAlpha = 0.45;
      const first = Math.max(x, Math.floor((this.camera.x - this.width / 2) / 40) * 40);
      for (let mark = Math.ceil(first / 40) * 40; mark < Math.min(x + width, this.camera.x + this.width / 2 + 40); mark += 40) {
        pen.fillRect(mark, y + 9, 2, mark % 200 === 0 ? 20 : 9);
      }
      pen.globalAlpha = 1;
      return;
    }
    if (kind === 'imagined') {
      if (world === 'truth') return this.dashed(x, y, width, height, COLOR.ghost, 0.34);
      pen.fillStyle = COLOR.imagined;
      pen.beginPath();
      pen.roundRect(x, y, width, height, isThin ? 9 : 14);
      pen.fill();
      pen.fillStyle = 'rgba(255, 255, 255, 0.3)';
      pen.fillRect(x + 8, y + 3, width - 16, 3);
      return;
    }
    const crack = run.cracks.get(block) ?? 0;
    if (crack >= THEORY.holds) return this.dashed(x, y, width, height, COLOR.theory, 0.14);
    const worn = crack / THEORY.holds;
    const shake = worn > 0 ? Math.sin(this.time * 70) * worn * 3 : 0;
    pen.fillStyle = `rgba(143, 208, 255, ${0.26 * (1 - worn * 0.8)})`;
    pen.fillRect(x + shake, y, width * 1, height);
    this.dashed(x + shake, y, width, height, COLOR.theory, 1 - worn * 0.5);
  }

  private dashed(x: number, y: number, width: number, height: number, color: string, alpha: number): void {
    const { pen } = this;
    pen.globalAlpha = alpha;
    pen.strokeStyle = color;
    pen.lineWidth = 2.5;
    pen.setLineDash([9, 7]);
    pen.strokeRect(x, y, width, height);
    pen.setLineDash([]);
    pen.globalAlpha = 1;
  }

  /** Real measurements. In the dream, you can see where they will be. */
  private drawRail(rail: Rail, world: World): void {
    const { pen } = this;
    const path = (): void => {
      pen.beginPath();
      rail.points.forEach(({ x, y }, i) => (i === 0 ? pen.moveTo(x, y) : pen.lineTo(x, y)));
    };
    pen.lineCap = 'round';
    const lines: [number, number][] = world === 'truth' ? [[18, 0.12], [9, 0.24], [4, 1]] : [[2.5, 0.3]];
    for (const [thickness, alpha] of lines) {
      pen.strokeStyle = COLOR.measured;
      pen.globalAlpha = alpha;
      pen.lineWidth = thickness;
      path();
      pen.stroke();
    }
    pen.globalAlpha = 1;
    if (!rail.orbit) return;
    const { star, half } = rail.orbit;
    pen.fillStyle = COLOR.measured;
    for (const [size, alpha] of world === 'truth' ? [[86, 0.1], [62, 0.16], [40, 1]] : [[40, 0.28]]) {
      pen.globalAlpha = alpha;
      this.circle(star.x, star.y, size);
    }
    // A planet runs along the same line, and it follows the same rule as you do.
    let distance = 0;
    for (let left = this.planetAt % 6; left > 0; left -= 0.02) {
      const { x, y } = spotAt(rail, distance);
      distance += 300 * Math.sqrt(Math.max(0.14, (2 * half) / Math.hypot(x - star.x, y - star.y) - 1)) * 0.02;
    }
    const planet = spotAt(rail, distance);
    pen.globalAlpha = world === 'truth' ? 0.9 : 0.25;
    pen.fillStyle = COLOR.theory;
    this.circle(planet.x, planet.y, 10);
    pen.globalAlpha = 1;
  }

  /* ---------- everything else in the level ---------- */

  private drawBeam(x: number, width: number, top: number, bottom: number, world: World): void {
    const { pen } = this;
    if (world === 'dream') {
      pen.globalAlpha = 0.3;
      pen.strokeStyle = COLOR.measured;
      pen.lineWidth = 2;
      pen.setLineDash([4, 12]);
      pen.beginPath();
      this.line(x, top, x, bottom);
      this.line(x + width, top, x + width, bottom);
      pen.stroke();
      pen.setLineDash([]);
      pen.globalAlpha = 1;
      return;
    }
    const middle = x + width / 2;
    const breath = 1 + 0.06 * Math.sin(this.time * 9 + x);
    for (const [share, alpha] of [[1.9, 0.12], [1, 0.42], [0.5, 0.95]]) {
      pen.globalAlpha = alpha;
      pen.fillStyle = share < 1 ? '#fff8e4' : COLOR.measured;
      pen.fillRect(middle - (width * share * breath) / 2, top, width * share * breath, bottom - top);
    }
    pen.globalAlpha = 1;
  }

  private drawJelly(x: number, y: number, world: World): void {
    const { pen } = this;
    const wobble = Math.sin(this.time * 4 + x) * 3;
    pen.beginPath();
    pen.ellipse(x, y, JELLY.radius + wobble, 28 - wobble, 0, Math.PI, 0);
    pen.quadraticCurveTo(x + 18, y + 15, x, y + 7);
    pen.quadraticCurveTo(x - 18, y + 15, x - JELLY.radius - wobble, y);
    if (world === 'truth') return this.ghostly();
    pen.fillStyle = COLOR.jelly;
    pen.fill();
    pen.fillStyle = 'rgba(255, 255, 255, 0.45)';
    this.circle(x - 11, y - 14, 5);
  }

  private drawMoth(x: number, y: number, world: World): void {
    const { pen } = this;
    const flap = Math.sin(this.time * 17 + y) * 9;
    pen.beginPath();
    pen.moveTo(x, y + 6);
    pen.lineTo(x - 26, y - 13 + flap);
    pen.lineTo(x - 5, y - 6);
    pen.lineTo(x + 5, y - 6);
    pen.lineTo(x + 26, y - 13 + flap);
    pen.closePath();
    if (world === 'truth') return this.ghostly();
    pen.fillStyle = COLOR.moth;
    pen.fill();
    this.circle(x, y, MOTH.radius * 0.62);
  }

  /** It is not there. But you may want to know where it would be. */
  private ghostly(): void {
    const { pen } = this;
    pen.globalAlpha = 0.34;
    pen.strokeStyle = COLOR.ghost;
    pen.lineWidth = 2;
    pen.setLineDash([5, 5]);
    pen.stroke();
    pen.setLineDash([]);
    pen.globalAlpha = 1;
  }

  private drawStar(x: number, y: number, size: number, color: string): void {
    const { pen } = this;
    pen.fillStyle = color;
    pen.beginPath();
    for (let i = 0; i < 8; i++) {
      const [angle, far] = [(i / 8) * Math.PI * 2, i % 2 === 0 ? size : size * 0.36];
      pen.lineTo(x + Math.cos(angle) * far, y + Math.sin(angle) * far);
    }
    pen.fill();
  }

  private drawFlag(x: number, y: number, isReached: boolean): void {
    const { pen } = this;
    pen.fillStyle = isReached ? COLOR.scarf : 'rgba(248, 241, 231, 0.35)';
    pen.fillRect(x - 2, y - 74, 4, 74);
    pen.beginPath();
    pen.moveTo(x + 2, y - 74);
    pen.lineTo(x + 34, y - 62);
    pen.lineTo(x + 2, y - 50);
    pen.fill();
  }

  private drawGoal({ x, y }: Point): void {
    if (!this.sees(x, x)) return;
    const { pen } = this;
    pen.fillStyle = COLOR.measured;
    for (const [size, alpha] of [[70, 0.12], [46, 0.2]]) {
      pen.globalAlpha = alpha;
      this.circle(x, y, size * (1 + 0.06 * Math.sin(this.time * 3)));
    }
    pen.globalAlpha = 1;
    this.drawStar(x, y, 34, '#fff6dc');
  }

  private drawSigns({ signs }: Level): void {
    const { pen } = this;
    for (const { x, y, keys } of signs) {
      if (!this.sees(x - 90, x + 90)) continue;
      const widths = keys.map((key) => (key.length > 1 ? 104 : 54));
      let left = x - (widths.reduce((sum, it) => sum + it + 10, -10)) / 2;
      keys.forEach((key, i) => {
        this.drawKey(left, y, widths[i], key);
        left += widths[i] + 10;
      });
      pen.textAlign = 'left';
    }
  }

  private drawKey(x: number, y: number, width: number, key: string): void {
    const { pen } = this;
    pen.fillStyle = 'rgba(12, 9, 24, 0.7)';
    pen.strokeStyle = 'rgba(248, 241, 231, 0.75)';
    pen.lineWidth = 2.5;
    pen.beginPath();
    pen.roundRect(x, y, width, 50, 10);
    pen.fill();
    pen.stroke();
    pen.fillStyle = COLOR.ink;
    pen.font = '600 24px "Segoe UI", sans-serif';
    pen.textAlign = 'center';
    pen.textBaseline = 'middle';
    pen.fillText(key, x + width / 2, y + 26);
  }

  /* ---------- you ---------- */

  private moveScarf(run: FlipRun, at: Point, seconds: number): void {
    const [first, ...others] = this.scarf;
    Object.assign(first, { x: at.x - run.facing * 4, y: at.y - 31 });
    let before = first;
    others.forEach((point, i) => {
      point.y += 60 * seconds;
      point.x += Math.sin(this.time * 11 - i) * 14 * seconds;
      const [dx, dy] = [point.x - before.x, point.y - before.y];
      const size = Math.hypot(dx, dy) || 1;
      if (size > 6.5) Object.assign(point, { x: before.x + (dx / size) * 6.5, y: before.y + (dy / size) * 6.5 });
      // It lies on the ground, and behind your back.
      if (run.standingOn) {
        point.y = Math.min(point.y, at.y - 4);
        if ((point.x - at.x) * run.facing > -i * 3) point.x += (at.x - run.facing * i * 3 - point.x) * Math.min(1, seconds * 9);
      }
      before = point;
    });
  }

  private drawPlayer(run: FlipRun, at: Point): void {
    const { pen, scarf } = this;
    pen.save();
    pen.translate(this.width / 2 - this.camera.x, this.height / 2 - this.camera.y);
    pen.strokeStyle = COLOR.scarf;
    pen.lineWidth = 7;
    pen.lineCap = 'round';
    pen.lineJoin = 'round';
    pen.beginPath();
    scarf.forEach(({ x, y }, i) => (i === 0 ? pen.moveTo(x, y) : pen.lineTo(x, y)));
    pen.stroke();
    pen.translate(at.x, at.y);
    const isRiding = run.ride !== undefined;
    const lean = isRiding ? Math.atan2(run.vy * run.facing, Math.abs(run.vx)) * run.facing : Math.max(-0.28, Math.min(0.28, run.vx * 0.00042));
    pen.rotate(lean);
    const flat = this.squash + (run.dashFor > 0 ? 0.3 : 0);
    pen.scale(run.facing * (1 + flat * 0.6), 1 - flat * 0.5);
    this.drawBody(run, '#f4e9d8', '#2a1c3b');
    pen.restore();
  }

  private drawBody(run: FlipRun, suit: string, visor: string): void {
    const { pen } = this;
    const isRunning = run.standingOn !== undefined && Math.abs(run.vx) > 30;
    const step = isRunning ? Math.sin(this.time * 26) * 8 : run.standingOn ? 0 : 5;
    pen.fillStyle = '#e79a4b';
    pen.beginPath();
    pen.roundRect(-10 + step * 0.7, -9 - Math.max(0, step) * 0.4, 10, 9, 3);
    pen.roundRect(0 - step * 0.7, -9 - Math.max(0, -step) * 0.4, 10, 9, 3);
    pen.fill();
    pen.fillStyle = suit;
    pen.beginPath();
    pen.roundRect(-10, -27, 20, 21, 7);
    pen.fill();
    this.circle(0, -34, 13);
    pen.fillStyle = visor;
    pen.beginPath();
    pen.ellipse(4, -34, 8, 7, 0, 0, Math.PI * 2);
    pen.fill();
  }

  /** Your best run so far. */
  private drawRival({ x, y }: Point): void {
    const { pen } = this;
    if (!this.sees(x, x)) return;
    const at = this.toScreen({ x, y });
    pen.globalAlpha = 0.4;
    pen.strokeStyle = COLOR.scarf;
    pen.lineWidth = 2.5;
    pen.beginPath();
    pen.roundRect(at.x - 11, at.y - 46, 22, 46, 11);
    pen.stroke();
    pen.globalAlpha = 1;
  }

  private drawTrail(run: FlipRun, at: Point, seconds: number): void {
    const { pen, trail } = this;
    for (const it of trail) it.age += seconds;
    while (trail.length > 0 && trail[0].age > TRAIL_SECONDS) trail.shift();
    if (run.lostFor <= 0 && (run.dashFor > 0 || Math.hypot(run.vx, run.vy) > 560)) trail.push({ ...at, facing: run.facing, age: 0 });
    pen.fillStyle = run.world === 'dream' ? COLOR.scarf : COLOR.measured;
    for (const { x, y, age } of trail) {
      const spot = this.toScreen({ x, y });
      const left = 1 - age / TRAIL_SECONDS;
      pen.globalAlpha = 0.24 * left;
      pen.beginPath();
      pen.roundRect(spot.x - 11 * left, spot.y - 23 - 22 * left, 22 * left, 44 * left, 11 * left);
      pen.fill();
    }
    pen.globalAlpha = 1;
  }

  private drawRings(seconds: number): void {
    const { pen, rings } = this;
    for (const it of rings) it.age += seconds;
    while (rings.length > 0 && rings[0].age > 0.4) rings.shift();
    pen.strokeStyle = '#ffe9b8';
    for (const { x, y, age } of rings) {
      const { x: left, y: top } = this.toScreen({ x, y });
      const share = age / 0.4;
      pen.globalAlpha = 1 - share;
      pen.lineWidth = 7 * (1 - share) + 1;
      pen.beginPath();
      pen.arc(left, top, 26 + 78 * share * (2 - share), 0, Math.PI * 2);
      pen.stroke();
    }
    pen.globalAlpha = 1;
  }

  private drawSparks(seconds: number): void {
    const { pen, sparks } = this;
    for (let i = sparks.length - 1; i >= 0; i--) {
      const spark = sparks[i];
      spark.left -= seconds;
      if (spark.left <= 0) {
        sparks.splice(i, 1);
        continue;
      }
      spark.vy += 500 * seconds;
      spark.x += spark.vx * seconds;
      spark.y += spark.vy * seconds;
      const { x, y } = this.toScreen(spark);
      pen.globalAlpha = spark.left / spark.life;
      pen.fillStyle = spark.color;
      pen.fillRect(x - spark.size / 2, y - spark.size / 2, spark.size, spark.size);
    }
    pen.globalAlpha = 1;
  }

  /* ---------- words ---------- */

  private drawWords({ time, best, stars, result, isWaiting, isMuted }: Words): void {
    const { pen, canvas } = this;
    // Words always have the same size, no matter how fast you are.
    const scale = canvas.height / VIEW_HEIGHT;
    const width = canvas.width / scale;
    pen.setTransform(scale, 0, 0, scale, 0, 0);
    pen.textBaseline = 'alphabetic';
    pen.shadowColor = 'rgba(5, 6, 13, 0.9)';
    pen.shadowBlur = 8;
    pen.fillStyle = COLOR.ink;
    pen.textAlign = 'center';
    pen.font = '700 30px "Segoe UI", sans-serif';
    pen.fillText(time, width / 2, 46);
    pen.font = '600 15px "Segoe UI", sans-serif';
    pen.fillStyle = COLOR.scarf;
    if (best) pen.fillText(`best ${best}`, width / 2, 68);
    pen.fillStyle = '#cfc7da';
    pen.textAlign = 'right';
    pen.fillText(`${stars}${isMuted ? '   sound off' : ''}`, width - 24, 40);
    pen.textAlign = 'left';
    pen.fillText('R  start over      M  sound', 24, 40);
    if (isWaiting) {
      pen.textAlign = 'center';
      pen.font = '600 20px "Segoe UI", sans-serif';
      pen.fillStyle = COLOR.ink;
      pen.fillText('A D  run        Space  jump        J  flip between dream and truth        K  dash', width / 2, VIEW_HEIGHT - 46);
    }
    if (result) {
      pen.fillStyle = 'rgba(9, 7, 20, 0.8)';
      pen.shadowBlur = 0;
      pen.fillRect(0, 84, width, 246);
      pen.textAlign = 'center';
      result.forEach((line, i) => {
        pen.font = `${i === 0 ? 700 : 600} ${i === 0 ? 58 : 21}px "Segoe UI", sans-serif`;
        pen.fillStyle = i === 0 ? COLOR.measured : COLOR.ink;
        pen.fillText(line, width / 2, i === 0 ? 162 : 176 + i * 36);
      });
    }
    pen.shadowBlur = 0;
    pen.textAlign = 'left';
  }

  private circle(x: number, y: number, radius: number): void {
    this.pen.beginPath();
    this.pen.arc(x, y, Math.max(0, radius), 0, Math.PI * 2);
    this.pen.fill();
  }

  private line(x1: number, y1: number, x2: number, y2: number): void {
    this.pen.moveTo(x1, y1);
    this.pen.lineTo(x2, y2);
  }
}

export { COLOR };
