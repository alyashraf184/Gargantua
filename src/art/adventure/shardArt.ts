import type Phaser from 'phaser';
import type { Point } from '../../logic/lens';
import { canSee } from '../../view';
import { makeCrystal, paintCrystal, traceCrystals, type CrystalLook } from '../crystal';
import { createGlow } from '../glow';
import { DEPTH, type Living, type Moment, type PictureKit } from '../kit';
import { Random } from '../random';
import { Figure } from './figure';

const SIZE = { width: 40, height: 48 };
const LOOK: CrystalLook = { deep: '#0f6d74', middle: '#38c9bd', bright: '#d6fff2', lightFrom: 'left' };
/** How long a shard flies up after it was touched. */
const FAREWELL_SECONDS = 0.55;
const SPARKLES = 6;

interface Shard extends Point {
  figure: Figure;
  glow: Phaser.GameObjects.Image;
  /** Seconds since it was picked up. */
  goneFor: number | undefined;
}

/** Small floating crystals to collect. */
export class ShardArt implements Living {
  private readonly shards: readonly Shard[];
  private readonly sparkles: readonly Phaser.GameObjects.Image[];
  private burst = { x: 0, y: 0, age: Infinity };

  /**
   * @param isTaken shards that are already gone when you arrive
   * @param glowDepth where their light is drawn
   */
  constructor(
    private readonly kit: PictureKit,
    places: readonly Point[],
    isTaken: (index: number) => boolean,
    glowDepth: number = DEPTH.targets + 1,
  ) {
    const { scene, stage } = kit;
    const random = new Random('shards');
    this.shards = places.map(({ x, y }, index) => ({
      figure: addShard(kit, random),
      glow: stage.addPainted(createGlow(scene, 0x4fe3d0).setDisplaySize(92, 92), glowDepth),
      x,
      y,
      goneFor: isTaken(index) ? FAREWELL_SECONDS : undefined,
    }));
    this.sparkles = Array.from({ length: SPARKLES }, () =>
      stage.addPainted(createGlow(scene, 0xb8fff0).setVisible(false), DEPTH.air + 1),
    );
  }

  take(index: number): void {
    const shard = this.shards[index];
    if (!shard) return;
    shard.goneFor = 0;
    this.burst = { x: shard.x, y: shard.y, age: 0 };
  }

  update(moment: Pick<Moment, 'seconds' | 'time' | 'scrollX'> & Partial<Pick<Moment, 'back'>>): void {
    const { seconds, time } = moment;
    const isStill = this.kit.isStill();
    this.shards.forEach((shard, i) => {
      const { figure, glow, x, y } = shard;
      if (shard.goneFor !== undefined) shard.goneFor += seconds;
      const gone = Math.min(1, (shard.goneFor ?? 0) / FAREWELL_SECONDS);
      const isInView = canSee(moment, x, 60);
      if (gone === 1 || !isInView) {
        figure.hide();
        glow.setVisible(false);
        return;
      }
      const bob = isStill ? 0 : Math.sin(time * 2.1 + i * 1.3) * 4;
      const turn = isStill ? 0 : Math.sin(time * 1.3 + i) * 0.12;
      const rise = isStill ? 0 : gone * 46;
      figure.place({ x, y: y + bob - rise, turn, scaleX: 1 + gone * 0.5, scaleY: 1 + gone * 0.5, alpha: 1 - gone });
      glow.setVisible(true).setPosition(x, y + bob - rise).setAlpha((0.4 + 0.12 * Math.sin(time * 3 + i)) * (1 - gone));
    });
    this.updateBurst(seconds, isStill);
  }

  private updateBurst(seconds: number, isStill: boolean): void {
    const { burst } = this;
    burst.age += seconds;
    const t = Math.min(1, burst.age / FAREWELL_SECONDS);
    this.sparkles.forEach((spark, i) => {
      const angle = (i / SPARKLES) * Math.PI * 2;
      const reach = 58 * (1 - (1 - t) ** 2);
      spark
        .setVisible(t < 1 && !isStill)
        .setPosition(burst.x + Math.cos(angle) * reach, burst.y + Math.sin(angle) * reach)
        .setDisplaySize(22 * (1 - t), 22 * (1 - t))
        .setAlpha(1 - t);
    });
  }
}

function addShard(kit: PictureKit, random: Random): Figure {
  const { width, height } = SIZE;
  const foot = { x: width / 2, y: height - 9 };
  const crystals = [
    makeCrystal(random, { x: foot.x + 7, y: foot.y }, 20, 0.2, 0.3),
    makeCrystal(random, foot, 34, 0.2, 0.12),
  ];
  const { outline, net } = traceCrystals(crystals);
  return new Figure(kit, {
    width,
    height,
    depth: DEPTH.targets + 2,
    outline,
    net,
    isSelfLit: true,
    draw: (context) => crystals.forEach((crystal) => paintCrystal(context, crystal, LOOK)),
  });
}
