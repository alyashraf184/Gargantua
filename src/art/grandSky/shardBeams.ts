import type Phaser from 'phaser';
import { canSee } from '../../view';
import type { Point } from '../field';
import { createGlow } from '../glow';
import { DEPTH, type ArtKit, type Living, type Moment } from '../kit';

const BEAM = { width: 34, height: 560 };
const FOOT = { width: 190, height: 74 };

/** In the dark, a thin light stands above every shard that nobody has found yet. */
export class ShardBeams implements Living {
  private readonly beams: readonly { beam: Phaser.GameObjects.Image; foot: Phaser.GameObjects.Image; x: number; y: number }[];

  constructor(
    private readonly kit: ArtKit,
    places: readonly Point[],
    private readonly isTaken: (index: number) => boolean,
  ) {
    const { scene, stage, pictures } = kit;
    const picture = pictures.paintSoft(16, 128, paintBeam);
    this.beams = places.map(({ x, y }) => ({
      beam: stage.addPainted(
        scene.add.image(x, y + 8, picture).setOrigin(0.5, 1).setDisplaySize(BEAM.width, BEAM.height).setBlendMode('ADD').setVisible(false),
        DEPTH.behindLand + 3,
      ),
      foot: stage.addPainted(createGlow(scene, 0x4fe3d0, x, y + 20).setDisplaySize(FOOT.width, FOOT.height).setVisible(false), DEPTH.targets),
      x,
      y,
    }));
  }

  update(moment: Moment): void {
    const { dusk, time } = moment;
    const now = this.kit.isStill() ? 0 : time;
    this.beams.forEach(({ beam, foot, x }, i) => {
      const isThere = dusk > 0.02 && !this.isTaken(i) && canSee(moment, x, 120);
      beam.setVisible(isThere);
      foot.setVisible(isThere);
      if (!isThere) return;
      const breath = 0.8 + 0.2 * Math.sin(now * 1.4 + i * 1.9);
      // One after the other, they grow out of the ground.
      const rise = Math.min(1, Math.max(0, dusk * 1.5 - (i % 4) * 0.12));
      beam.setDisplaySize(BEAM.width, BEAM.height * rise).setAlpha(0.62 * rise * breath);
      foot.setAlpha(0.5 * rise * breath);
    });
  }
}

/** Bright at the foot, and gone at the top. */
function paintBeam(context: CanvasRenderingContext2D): void {
  for (let y = 0; y < 128; y++) {
    const up = 1 - y / 127;
    const light = context.createLinearGradient(0, 0, 16, 0);
    const solid = (1 - up) ** 1.7 * 0.85;
    light.addColorStop(0, 'rgba(90, 240, 220, 0)');
    light.addColorStop(0.38, `rgba(90, 240, 220, ${solid * 0.28})`);
    light.addColorStop(0.5, `rgba(214, 255, 246, ${solid})`);
    light.addColorStop(0.62, `rgba(90, 240, 220, ${solid * 0.28})`);
    light.addColorStop(1, 'rgba(90, 240, 220, 0)');
    context.fillStyle = light;
    context.fillRect(0, y, 16, 1);
  }
}
