import Phaser from 'phaser';
import { DEPTH, type ArtKit, type Living, type Moment, type ScreenSpot } from './kit';

/** Wide rings of light that grow out of the star, like the rings in a pond. */
export interface SkyRingsLook {
  /** The rings take turns with these colors. */
  colors: readonly number[];
  count: number;
  /** How far they get, in pixels, and how long that takes. */
  reach: number;
  seconds: number;
}

const PICTURE = 256;
/** Where in the picture the ring is brightest, compared with its edge. */
const BRIGHTEST = 0.86;

export class SkyRings implements Living {
  /** 0 is invisible, 1 is the full light. */
  strength = 0;
  private readonly rings: readonly Phaser.GameObjects.Image[];
  private time = 0;

  constructor(
    private readonly kit: ArtKit,
    private readonly look: SkyRingsLook,
    private readonly star: () => ScreenSpot,
  ) {
    const { scene, stage, pictures } = kit;
    const picture = pictures.paintSoft(PICTURE, PICTURE, (context) => {
      const middle = PICTURE / 2;
      const light = context.createRadialGradient(middle, middle, 0, middle, middle, middle);
      const steps = [[0.5, 0], [0.74, 0.16], [BRIGHTEST, 1], [0.9, 0.35], [1, 0]] as const;
      for (const [at, solid] of steps) light.addColorStop(at, `rgba(255, 255, 255, ${solid})`);
      context.fillStyle = light;
      context.fillRect(0, 0, PICTURE, PICTURE);
    });
    this.rings = Array.from({ length: look.count }, (_, i) =>
      stage.addPainted(
        scene.add
          .image(0, 0, picture)
          .setScrollFactor(0)
          .setTint(look.colors[i % look.colors.length])
          .setBlendMode(Phaser.BlendModes.ADD),
        DEPTH.sky + 2,
      ),
    );
  }

  update({ seconds }: Moment): void {
    if (!this.kit.isStill()) this.time += seconds;
    const { strength, look } = this;
    const { x, y, radius } = this.star();
    this.rings.forEach((ring, i) => {
      ring.setVisible(strength > 0.01);
      if (strength <= 0.01) return;
      const t = (this.time / look.seconds + i / look.count) % 1;
      const size = ((radius + look.reach * t) / BRIGHTEST) * 2;
      ring
        .setPosition(x, y)
        .setDisplaySize(size, size)
        .setAlpha(strength * Math.min(1, t * 6) * (1 - t) ** 1.2 * 0.8);
    });
  }
}
