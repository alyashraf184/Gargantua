import type Phaser from 'phaser';
import { VIEW } from '../../config/tuning';
import type { Lava } from '../../logic/adventure/lava';
import { css, rgb } from '../color';
import { createGlow } from '../glow';
import { HONEST } from '../honest';
import { DEPTH, type ArtKit, type Living, type Moment, type Shade } from '../kit';

/** One wave of the surface. The picture is as wide as a whole number of them. */
const WAVE = 185;
const WAVES = 9;
const HEIGHT = 620;
/** The surface may swing this far above and below its real height. */
const CREST = 7;
const LIGHTS = 5;

/** A flood of lava. It fills the valleys from behind the land and lights up everything. */
export class LavaArt implements Living {
  private readonly images: readonly Phaser.GameObjects.Image[];
  private readonly lights: readonly Phaser.GameObjects.Image[];

  constructor(
    private readonly kit: ArtKit,
    private readonly lava: Lava,
    private readonly shades: readonly Shade[],
  ) {
    const { scene, stage, pictures } = kit;
    const width = WAVE * WAVES;
    const surface = new Path2D();
    for (let x = 0; x <= width; x += 5) surface.lineTo(x, CREST + 1 - CREST * Math.sin((x / WAVE) * Math.PI * 2));
    const body = new Path2D(surface);
    body.lineTo(width, HEIGHT);
    body.lineTo(0, HEIGHT);
    body.closePath();
    const melt = pictures.paintSoft(width, HEIGHT, (context) => {
      const colors = context.createLinearGradient(0, 0, 0, HEIGHT);
      for (const [at, color] of [
        [0, '#fff6b8'], [0.025, '#ffd257'], [0.1, '#ff8a2a'], [0.35, '#e2521a'], [1, '#8d210c'],
      ] as const) {
        colors.addColorStop(at, color);
      }
      context.fillStyle = colors;
      context.fill(body);
      context.lineWidth = 3;
      context.strokeStyle = '#fffbe0';
      context.stroke(surface);
    });
    const wire = pictures.paintSoft(width, 40, (context) => {
      context.lineWidth = 1.6;
      context.strokeStyle = css(rgb(HONEST.edge), 0.8);
      context.stroke(surface);
    });
    this.images = [
      stage.addPainted(scene.add.image(0, 0, melt).setOrigin(0), DEPTH.land - 1),
      stage.addHonest(scene.add.image(0, 0, wire).setOrigin(0), DEPTH.land - 1),
    ];
    this.lights = Array.from({ length: LIGHTS }, () =>
      stage.addPainted(createGlow(scene, 0xff7a26).setDisplaySize(560, 260), DEPTH.targets + 1),
    );
  }

  update({ time, scrollX }: Moment): void {
    const { level } = this.lava;
    const isStill = this.kit.isStill();
    const isThere = level !== undefined;
    const drift = isStill ? 0 : (time * 24) % WAVE;
    const swell = isStill ? 0 : Math.sin(time * 1.7) * 2;
    // The picture jumps by whole waves, so nobody sees that it follows the view.
    const x = Math.floor((scrollX - drift) / WAVE) * WAVE + drift - WAVE;
    for (const image of this.images) {
      image.setVisible(isThere).setPosition(x, (level ?? 0) - CREST - 1 + swell);
    }
    // It glows so brightly that no roof keeps the dark below it.
    for (const { image, top, bottom } of this.shades) {
      const free = ((level ?? bottom) - top) / (bottom - top);
      image.setAlpha(Math.min(1, Math.max(0, free)) ** 2);
    }
    this.lights.forEach((light, i) => {
      const flicker = isStill ? 0 : Math.sin(time * 2.1 + i * 1.7) * 0.07;
      light
        .setVisible(isThere)
        .setPosition(scrollX + (VIEW.width * (i + 0.5)) / LIGHTS, (level ?? 0) - 10)
        .setAlpha(0.34 + flicker);
    });
  }
}
