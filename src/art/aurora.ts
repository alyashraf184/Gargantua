import Phaser from 'phaser';
import { VIEW } from '../config/tuning';
import { mixColors, rgb } from './color';
import { DEPTH, type ArtKit, type Living, type Moment } from './kit';

/** Curtains of light in the sky, made of many soft upright rays. */
export interface AuroraLook {
  /** The bright lower edge of a curtain, and the color it fades into. */
  low: string;
  high: string;
  curtains: readonly {
    /** Where its lower edge hangs on the screen. */
    y: number;
    /** How tall its rays are, and how strongly it shines. */
    height: number;
    strength: number;
    /** How far it moves when you walk. Things far away barely move. */
    closeness: number;
  }[];
}

/** One ray every so many pixels. They are much wider than that, so they melt. */
const SPACING = 26;
const RAY = { width: 32, height: 256 };

export class Aurora implements Living {
  /** 0 is invisible, 1 is the full light. */
  strength = 0;
  private readonly rays: { image: Phaser.GameObjects.Image; place: number; curtain: number }[] = [];
  private time = 0;

  constructor(
    private readonly kit: ArtKit,
    private readonly look: AuroraLook,
  ) {
    const { scene, stage, pictures } = kit;
    const picture = pictures.paintSoft(RAY.width, RAY.height, (context) => paintRay(context, look));
    const count = Math.ceil(VIEW.width / SPACING) + 5;
    look.curtains.forEach((_, curtain) => {
      for (let place = 0; place < count; place++) {
        const image = scene.add
          .image(0, 0, picture)
          .setOrigin(0.5, 1)
          .setScrollFactor(0)
          .setBlendMode(Phaser.BlendModes.ADD);
        this.rays.push({ image: stage.addPainted(image, DEPTH.sky + 2), place, curtain });
      }
    });
  }

  update({ seconds, scrollX }: Moment): void {
    if (!this.kit.isStill()) this.time += seconds;
    const { time, strength } = this;
    const width = (Math.ceil(VIEW.width / SPACING) + 5) * SPACING;
    for (const { image, place, curtain } of this.rays) {
      image.setVisible(strength > 0.01);
      if (strength <= 0.01) continue;
      const it = this.look.curtains[curtain];
      const walked = place * SPACING - scrollX * it.closeness;
      const x = (((walked % width) + width) % width) - SPACING * 2;
      // Folds belong to a place in the sky and not to a place on the screen.
      const at = (x + scrollX * it.closeness) / 100 + curtain * 7;
      const fold = Math.sin(at * 0.74 + time * 0.13) + 0.5 * Math.sin(at * 1.9 - time * 0.21);
      const flicker = 0.5 + 0.5 * Math.sin(at * 3.1 + time * 0.55 + Math.sin(at * 0.6 - time * 0.17) * 2.4);
      const drift = 0.5 + 0.5 * Math.sin(at * 0.43 - time * 0.09 + curtain * 2);
      image.setPosition(x, it.y + fold * 34);
      image.setDisplaySize(SPACING * 3.4, it.height * (0.72 + 0.4 * flicker));
      image.setAlpha(strength * it.strength * (0.2 + 0.8 * flicker) * (0.15 + 0.85 * drift));
    }
  }
}

function paintRay(context: CanvasRenderingContext2D, { low, high }: AuroraLook): void {
  const { width, height } = RAY;
  const image = context.createImageData(width, height);
  for (let row = 0; row < height; row++) {
    const up = 1 - row / height;
    // A quick start at the lower edge, then a long fade toward the stars.
    const shine = Math.min(1, up / 0.07) ** 1.5 * (1 - up) ** 1.7;
    const [red, green, blue] = mixColors(rgb(low), rgb(high), Math.min(1, up * 1.7));
    for (let column = 0; column < width; column++) {
      const side = Math.cos(((column + 0.5) / width - 0.5) * Math.PI) ** 2;
      image.data.set([red, green, blue, shine * side * 255], (row * width + column) * 4);
    }
  }
  context.putImageData(image, 0, 0);
  // Makes sure that nothing of the edge of the picture can ever be seen.
  context.clearRect(0, height - 1, width, 1);
}
