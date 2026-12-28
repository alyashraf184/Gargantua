import type Phaser from 'phaser';
import { createGlow } from '../glow';
import { DEPTH, type Living, type Moment, type PictureKit } from '../kit';

const SECONDS = 0.42;
const PICTURE = 256;

/** The wave of light that runs out from the suit, or from the ship. */
export class PulseArt implements Living {
  private readonly ring: Phaser.GameObjects.Image;
  private readonly flash: Phaser.GameObjects.Image;
  private age = Infinity;

  constructor(
    private readonly kit: PictureKit,
    private readonly reach: number,
  ) {
    const { scene, stage, pictures } = kit;
    const picture = pictures.paint(PICTURE, PICTURE, paintRing);
    this.ring = stage.addPainted(scene.add.image(0, 0, picture).setBlendMode('ADD').setVisible(false), DEPTH.air);
    this.flash = stage.addPainted(createGlow(scene, 0xbdfff2).setVisible(false), DEPTH.air);
  }

  send(x: number, y: number): void {
    this.age = 0;
    this.moveTo(x, y);
  }

  /** For a pulse that stays with somebody who moves on. */
  moveTo(x: number, y: number): void {
    this.ring.setPosition(x, y);
    this.flash.setPosition(x, y);
  }

  update({ seconds }: Pick<Moment, 'seconds'>): void {
    this.age += seconds;
    const t = Math.min(1, this.age / SECONDS);
    const isOver = t === 1;
    // With less motion, the ring does not grow. It shows its reach and fades.
    const spread = this.kit.isStill() ? 1 : 1 - (1 - t) ** 3;
    const size = this.reach * 2 * (0.15 + 0.85 * spread);
    this.ring.setVisible(!isOver).setDisplaySize(size, size).setAlpha((1 - t) ** 1.2);
    this.flash.setVisible(!isOver).setDisplaySize(size * 1.1, size * 1.1).setAlpha(0.55 * (1 - t) ** 2);
  }
}

function paintRing(context: CanvasRenderingContext2D): void {
  const middle = PICTURE / 2;
  const light = context.createRadialGradient(middle, middle, 0, middle, middle, middle);
  for (const [at, solid] of [[0.5, 0], [0.8, 0.14], [0.93, 0.95], [0.97, 0.6], [1, 0]] as const) {
    light.addColorStop(at, `rgba(190, 255, 240, ${solid})`);
  }
  context.fillStyle = light;
  context.fillRect(0, 0, PICTURE, PICTURE);
}
