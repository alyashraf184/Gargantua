import type Phaser from 'phaser';
import { GLASS } from '../../config/adventureTuning';
import { VIEW } from '../../config/tuning';
import type { Tag } from '../../data/types';
import { grainsOf, type GlassLine, type GlassStorm } from '../../logic/adventure/glassStorm';
import { DEPTH, type ArtKit, type Living, type Moment } from '../kit';
import type { Puffs } from '../puffs';
import { Random } from '../random';
import { Figure } from './figure';

/** From the first light to the last grain, in seconds. */
const LONGEST = GLASS.signSeconds + (GLASS.view * 2 + GLASS.length) / GLASS.speed;
/** More lines than this are never on their way at once, not even when a guardian hurries them. */
const MOST = Math.ceil((LONGEST * Math.max(1, GLASS.guardianPace)) / GLASS.every[0]);
/** A line is made of short pieces, because it ends at the first thing in its way. */
const SIGN = { width: 120, height: 18 };
const SIGNS = Math.ceil((GLASS.view * 2) / SIGN.width);
const SWARM = { width: 66, height: GLASS.thickness * 2 + 10 };
const SWARMS = Math.ceil(GLASS.length / SWARM.width);
/** The fine dust of glass that flies through the whole picture during a storm. */
const DUST = 46;
const STREAK = { width: 90, height: 6 };

/** The same thing twice: once for imagined glass, and once for glass that could be real. */
type Twins = readonly [imagined: Figure, real: Figure];

interface Drawn {
  signs: readonly Twins[];
  swarms: readonly Twins[];
}

/** Glass that flies sideways: first a thin line, and then a swarm of sharp grains. */
export class GlassArt implements Living {
  private readonly drawn: readonly Drawn[];
  private readonly dust: { images: Phaser.GameObjects.Image[]; x: number; y: number; pace: number }[];
  private blown = 0;
  /** Lines that have already ended in a cloud of splinters. */
  private readonly burst = new WeakSet<GlassLine>();

  constructor(
    private readonly kit: ArtKit,
    private readonly storm: GlassStorm,
    private readonly puffs: Puffs,
  ) {
    const random = new Random('glass storm');
    const twins = (add: (tag: Tag) => Figure): Twins => [add('imagined'), add('theory')];
    this.drawn = Array.from({ length: MOST }, () => ({
      signs: Array.from({ length: SIGNS }, () => twins((tag) => addSign(kit, tag))),
      swarms: Array.from({ length: SWARMS }, (_, i) => twins((tag) => addSwarm(kit, tag, i))),
    }));
    const { scene, stage, pictures } = kit;
    const streak = pictures.paint(STREAK.width, STREAK.height, paintStreak);
    this.dust = Array.from({ length: DUST }, () => ({
      // The wind is real, and the glass in it could be. So there is a paler twin.
      images: [
        stage.addPainted(scene.add.image(0, 0, streak), DEPTH.air - 2),
        stage.addHonest(scene.add.image(0, 0, streak), DEPTH.air - 2),
      ].map((image) => image.setScrollFactor(0).setVisible(false)),
      x: random.between(0, 1500),
      y: random.between(0, VIEW.height),
      pace: random.between(0.8, 1.5),
    }));
  }

  update(moment: Moment): void {
    this.blowDust(moment);
    const isStill = this.kit.isStill();
    this.drawn.forEach((drawn, i) => {
      const line = this.storm.lines[i];
      const kind = line?.isReal ? 1 : 0;
      for (const twins of [...drawn.signs, ...drawn.swarms]) twins[1 - kind]?.hide();
      if (!line) {
        for (const twins of [...drawn.signs, ...drawn.swarms]) twins[kind].hide();
        return;
      }
      this.placeSigns(drawn, line, kind, isStill ? 1 : 0.82 + 0.18 * Math.sin(moment.time * 22));
      this.placeSwarms(drawn, line, kind);
    });
  }

  private placeSigns({ signs }: Drawn, { left, from, to, y }: GlassLine, kind: 0 | 1, blink: number): void {
    // The line grows quickly, and gets stronger until the glass comes.
    const age = GLASS.signSeconds - left;
    const end = Math.min(to, from + (age / 0.22) * GLASS.view * 2);
    signs.forEach((twins, i) => {
      const x = from + i * SIGN.width;
      const isThere = left > -0.05 && x < end;
      if (!isThere) return twins[kind].hide();
      // The last piece gets squeezed, so that it ends exactly at the wall.
      const share = Math.min(1, (to - x) / SIGN.width);
      twins[kind].place({ x, y, scaleX: share, alpha: Math.min(1, 0.65 + age * 0.55) * blink });
    });
  }

  private placeSwarms({ swarms }: Drawn, line: GlassLine, kind: 0 | 1): void {
    const { head } = grainsOf(line);
    swarms.forEach((twins, i) => {
      const x = head - (i + 0.5) * SWARM.width;
      if (line.left > 0 || x < line.from || x + SWARM.width / 2 > line.to + 10) return twins[kind].hide();
      twins[kind].place({ x, y: line.y });
    });
    // Splinters, where it hits something.
    const { blocks } = this.kit.terrain;
    if (this.burst.has(line) || head < line.to || !blocks.some(({ x }) => x === line.to)) return;
    this.burst.add(line);
    if (!this.kit.isStill()) this.puffs.burst(line.to, line.y, 0.4);
  }

  private blowDust({ seconds, time }: Moment): void {
    const { strength } = this.storm;
    const isStill = this.kit.isStill();
    if (!isStill) this.blown += 1250 * seconds;
    for (const { images, x, y, pace } of this.dust) {
      const isThere = strength > 0.01 && !isStill;
      const at = ((x + this.blown * pace) % 1500) - 110;
      images.forEach((image, i) => {
        image
          .setVisible(isThere)
          .setPosition(at, y + Math.sin(time * 3 + x) * 5)
          .setAlpha(strength * (i === 0 ? 0.75 : 0.3));
      });
    }
  }
}

/** Small arrows in a warm color, because everything else here is blue. They show where glass will fly. */
function addSign(kit: ArtKit, tag: Tag): Figure {
  const { width, height } = SIGN;
  const middle = height / 2;
  const dashes = new Path2D();
  for (let x = 6; x < width; x += 40) {
    dashes.moveTo(x, middle);
    dashes.lineTo(x + 22, middle);
    dashes.moveTo(x + 16, middle - 5);
    dashes.lineTo(x + 22, middle);
    dashes.lineTo(x + 16, middle + 5);
  }
  return new Figure(kit, {
    tag,
    width,
    height,
    pivot: { x: 0, y: middle },
    depth: DEPTH.explorer - 3,
    outline: dashes,
    isHollow: true,
    draw: (context) => {
      context.lineCap = 'round';
      context.lineJoin = 'round';
      for (const [color, line] of [['#2b1038', 7.5], ['#ff8a2b', 4], ['#ffe07a', 1.8]] as const) {
        context.lineWidth = line;
        context.strokeStyle = color;
        context.stroke(dashes);
      }
    },
  });
}

/** Many small splinters, all of them with their points to the right. */
function addSwarm(kit: ArtKit, tag: Tag, order: number): Figure {
  const { width, height } = SWARM;
  const random = new Random(`splinters ${order}`);
  const splinters = Array.from({ length: 9 }, (_, i) => {
    const long = random.between(14, 27);
    const thick = random.between(3, 6.5);
    const x = random.between(4, width - long - 2);
    // Closer to the middle of the line there is more of it.
    const y = height / 2 + (i % 2 === 0 ? -1 : 1) * random.between(0, 1) ** 1.3 * (height / 2 - 5);
    const path = new Path2D();
    path.moveTo(x, y);
    path.lineTo(x + long * 0.62, y - thick / 2);
    path.lineTo(x + long, y);
    path.lineTo(x + long * 0.55, y + thick / 2);
    path.closePath();
    return { path, color: random.pick(['#ffffff', '#c4efff', '#8fd6ff', '#eafaff']) };
  });
  const outline = new Path2D();
  for (const { path } of splinters) outline.addPath(path);
  return new Figure(kit, {
    tag,
    width,
    height,
    depth: DEPTH.explorer + 4,
    outline,
    draw: (context) => {
      // A soft dark band behind the splinters, for the parts of the sky that are as bright as they are.
      const tail = context.createLinearGradient(0, 0, 0, height);
      tail.addColorStop(0, 'rgba(24, 52, 130, 0)');
      tail.addColorStop(0.5, 'rgba(24, 52, 130, 0.42)');
      tail.addColorStop(1, 'rgba(24, 52, 130, 0)');
      context.fillStyle = tail;
      context.fillRect(0, 0, width, height);
      if (order === 0) fadeOut(context, width * 0.4, width);
      if (order === SWARMS - 1) fadeOut(context, width * 0.6, 0);
      context.lineJoin = 'round';
      for (const { path, color } of splinters) {
        context.lineWidth = 3.2;
        context.strokeStyle = '#10235c';
        context.stroke(path);
        context.fillStyle = color;
        context.fill(path);
      }
    },
  });
}

/** What is there already gets see-through on the way from one x to another. */
function fadeOut(context: CanvasRenderingContext2D, from: number, to: number): void {
  const { width, height } = SWARM;
  const fade = context.createLinearGradient(from, 0, to, 0);
  fade.addColorStop(0, 'rgba(0, 0, 0, 1)');
  fade.addColorStop(1, 'rgba(0, 0, 0, 0)');
  context.save();
  context.globalCompositeOperation = 'destination-in';
  context.fillStyle = fade;
  context.fillRect(0, 0, width, height);
  context.restore();
}

function paintStreak(context: CanvasRenderingContext2D): void {
  const { width, height } = STREAK;
  const light = context.createLinearGradient(0, 0, width, 0);
  light.addColorStop(0, 'rgba(230, 248, 255, 0)');
  light.addColorStop(0.9, 'rgba(230, 248, 255, 0.8)');
  light.addColorStop(1, 'rgba(255, 255, 255, 1)');
  context.fillStyle = light;
  context.beginPath();
  context.moveTo(0, height / 2);
  context.lineTo(width - 5, height / 2 - 1.6);
  context.lineTo(width, height / 2);
  context.lineTo(width - 5, height / 2 + 1.6);
  context.fill();
}
