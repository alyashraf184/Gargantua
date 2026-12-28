import type Phaser from 'phaser';
import { DEPTH, type PictureKit } from '../kit';

const STARS = 3;
/** The sign that somebody is about to attack. */
const SIGN = { width: 30, height: 40 };

/**
 * The two signs above a creature: a "!" right before it attacks, and little
 * stars that circle around its head while it is stunned.
 */
export class MoodSigns {
  private readonly stars: readonly Phaser.GameObjects.Image[];
  private readonly sign: Phaser.GameObjects.Image;

  /** @param orbit how far away from the head the stars fly */
  constructor(
    private readonly kit: PictureKit,
    private readonly orbit = 22,
  ) {
    const { scene, stage, pictures } = kit;
    const star = pictures.paint(18, 18, paintStar);
    this.stars = Array.from({ length: STARS }, () =>
      stage.addPainted(scene.add.image(0, 0, star).setVisible(false), DEPTH.air + 1),
    );
    const sign = pictures.paint(SIGN.width, SIGN.height, paintSign);
    this.sign = stage.addPainted(scene.add.image(0, 0, sign).setVisible(false), DEPTH.air + 1);
  }

  /** @param y the top of the creature's head */
  update(x: number, y: number, time: number, isWarning: boolean, stunnedFor: number): void {
    const isStill = this.kit.isStill();
    const hop = isStill ? 0 : Math.abs(Math.sin(time * 11)) * 5;
    this.sign.setVisible(isWarning).setPosition(x, y - 26 - hop);
    this.stars.forEach((star, i) => {
      const angle = (isStill ? 0 : time * 4.2) + (i / STARS) * Math.PI * 2;
      star
        .setVisible(stunnedFor > 0)
        .setPosition(x + Math.cos(angle) * this.orbit, y - 12 + Math.sin(angle) * this.orbit * 0.27)
        // They fade in the last half second: it is about to wake up.
        .setAlpha(Math.min(1, stunnedFor * 2));
    });
  }
}

function paintStar(context: CanvasRenderingContext2D): void {
  context.translate(9, 9);
  context.beginPath();
  for (let i = 0; i < 10; i++) {
    const angle = (i / 10) * Math.PI * 2 - Math.PI / 2;
    const reach = i % 2 === 0 ? 7.5 : 3.2;
    context.lineTo(Math.cos(angle) * reach, Math.sin(angle) * reach);
  }
  context.closePath();
  context.lineJoin = 'round';
  context.lineWidth = 2.5;
  context.strokeStyle = '#2b1a2e';
  context.stroke();
  context.fillStyle = '#fff0b8';
  context.fill();
}

function paintSign(context: CanvasRenderingContext2D): void {
  const { width, height } = SIGN;
  context.beginPath();
  context.roundRect(2, 2, width - 4, height - 12, 9);
  context.moveTo(width / 2 - 6, height - 11);
  context.lineTo(width / 2, height - 3);
  context.lineTo(width / 2 + 6, height - 11);
  context.lineWidth = 3;
  context.strokeStyle = '#20101a';
  context.stroke();
  context.fillStyle = '#fff4dc';
  context.fill();
  context.fillStyle = '#b3261e';
  context.beginPath();
  context.roundRect(width / 2 - 2.6, 7, 5.2, 12, 2.4);
  context.arc(width / 2, 24, 2.9, 0, Math.PI * 2);
  context.fill();
}
