import type Phaser from 'phaser';
import { canSee } from '../../view';
import { css, rgb } from '../color';
import { addTagged } from '../honest';
import { DEPTH, type Living, type Moment, type PictureKit } from '../kit';
import { Random } from '../random';

/** Air or gas that flows straight up or straight down. */
export interface StreamPlace {
  /** Its middle. */
  x: number;
  width: number;
  /** Here the arrows appear, and there they fade away. */
  from: number;
  to: number;
  /** How fast they fly. */
  speed: number;
  /** Some only flow now and then. Without this, they always do. */
  isOn?: () => boolean;
  /** Colors the light. Without this, it is a pale green. */
  color?: number | false;
}

const ARROW = { width: 26, height: 78 };
/** One arrow for about this many pixels of height. */
const SPACING = 44;
/** Over this distance they fade in and out. */
const SOFT = 90;
const LIGHT = '#eafff2';

interface Arrow {
  images: readonly Phaser.GameObjects.Image[];
  side: number;
  start: number;
  pace: number;
  phase: number;
}

interface Stream {
  place: StreamPlace;
  /** The shine behind the arrows. */
  shine: Phaser.GameObjects.Image;
  height: number;
  /** -1 is up. */
  way: -1 | 1;
  arrows: readonly Arrow[];
  isShown: boolean;
}

/** Streams you can feel: soft light, and thin arrows that show which way they push. */
export class StreamArt implements Living {
  private readonly streams: readonly Stream[];

  constructor(
    private readonly kit: PictureKit,
    places: readonly StreamPlace[],
  ) {
    const { scene, stage, pictures } = kit;
    const random = new Random('streams');
    const shine = pictures.paintSoft(32, 128, paintShine);
    this.streams = places.map((place) => {
      const { x, width, from, to } = place;
      const height = Math.abs(to - from);
      const way = to < from ? -1 : 1;
      const light = scene.add
        .image(x, from - way * 6, shine)
        .setOrigin(0.5, way === -1 ? 1 : 0)
        .setFlipY(way === 1)
        .setDisplaySize(width * 1.25, height * 1.06);
      const count = Math.ceil(height / SPACING);
      if (place.color) light.setTint(place.color);
      return {
        place,
        height,
        way,
        shine: stage.addPainted(light, DEPTH.behindLand + 6),
        arrows: Array.from({ length: count }, (_, i) => ({
          images: this.arrow(way, place.color),
          side: random.between(-0.42, 0.42),
          start: i / count,
          pace: random.between(0.85, 1.2),
          phase: random.between(0, 6),
        })),
        isShown: true,
      };
    });
  }

  update(moment: Pick<Moment, 'time' | 'scrollX'> & Partial<Pick<Moment, 'back'>>): void {
    const { time } = moment;
    for (const stream of this.streams) {
      const { x, width, isOn } = stream.place;
      const isInView = canSee(moment, x, width) && isOn?.() !== false;
      if (isInView) this.flow(stream, time);
      if (isInView === stream.isShown) continue;
      stream.isShown = isInView;
      stream.shine.setVisible(isInView);
      for (const { images } of stream.arrows) for (const image of images) image.setVisible(isInView);
    }
  }

  private arrow(way: -1 | 1, color: StreamPlace['color']): Phaser.GameObjects.Image[] {
    const [painted, wire] = addArrow(this.kit);
    if (color) painted.setTint(color);
    return [painted, wire].map((image) => image.setFlipY(way === 1));
  }

  private flow({ place, shine, height, way, arrows }: Stream, time: number): void {
    const isStill = this.kit.isStill();
    const usual = place.color ? 0.62 : 0.28;
    shine.setAlpha(isStill ? usual : usual + 0.06 * Math.sin(time * 1.7));
    for (const { images, side, start, pace, phase } of arrows) {
      const share = ((isStill ? 0 : (time * place.speed * pace) / height) + start) % 1;
      const come = share * height;
      const strength = Math.min(1, come / SOFT, (height - come) / SOFT);
      const x = place.x + side * place.width + (isStill ? 0 : Math.sin(time * 1.5 + phase) * 6);
      for (const image of images) image.setPosition(x, place.from + way * come).setAlpha(strength * 0.85);
    }
  }
}

/** The streams are ours, so in Reality View the arrows are thin lines. They point up. */
function addArrow(kit: PictureKit): Phaser.GameObjects.Image[] {
  const { width, height } = ARROW;
  const middle = width / 2;
  const line = new Path2D();
  line.moveTo(middle, height - 3);
  line.lineTo(middle, 4);
  line.moveTo(middle - 7, 13);
  line.lineTo(middle, 4);
  line.lineTo(middle + 7, 13);
  const images = addTagged(kit, {
    tag: 'imagined',
    x: 0,
    y: 0,
    ...ARROW,
    depth: DEPTH.air - 4,
    outline: line,
    draw: (context) => {
      const fade = context.createLinearGradient(0, 0, 0, height);
      fade.addColorStop(0, css(rgb(LIGHT), 0.95));
      fade.addColorStop(0.35, css(rgb(LIGHT), 0.6));
      fade.addColorStop(1, css(rgb(LIGHT), 0));
      context.lineCap = 'round';
      context.lineJoin = 'round';
      context.lineWidth = 2.6;
      context.strokeStyle = fade;
      context.stroke(line);
    },
  });
  return images.map((image) => image.setOrigin(0.5));
}

function paintShine(context: CanvasRenderingContext2D): void {
  const { width, height } = context.canvas;
  const across = context.createLinearGradient(0, 0, width, 0);
  for (const [at, solid] of [[0, 0], [0.3, 0.75], [0.5, 1], [0.7, 0.75], [1, 0]] as const) {
    across.addColorStop(at, css(rgb('#bff5dc'), solid));
  }
  context.fillStyle = across;
  context.fillRect(0, 0, width, height);
  // It melts away at the top, where the air is still again.
  context.globalCompositeOperation = 'destination-in';
  const up = context.createLinearGradient(0, 0, 0, height);
  up.addColorStop(0, 'rgba(0, 0, 0, 0)');
  up.addColorStop(0.35, 'rgba(0, 0, 0, 0.7)');
  up.addColorStop(1, 'rgba(0, 0, 0, 1)');
  context.fillStyle = up;
  context.fillRect(0, 0, width, height);
}
