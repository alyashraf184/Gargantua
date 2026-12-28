import type Phaser from 'phaser';
import { VIEW } from '../../config/tuning';
import type { Stage } from '../../logic/adventure/rhythm';
import { createGlow } from '../glow';
import { DEPTH, type PictureKit, type ScreenSpot } from '../kit';

export const SHADE_SIGN = 54;

/** What the light needs to know about a flare. */
interface FlareClock {
  readonly stage: Stage;
  /** Seconds until the next stage. */
  readonly left: number;
}

/**
 * The light of a flare: the star swells, and everything turns bright. Flares were
 * really measured, so all of this is there in Reality View too.
 */
export class FlareLight {
  /** How far the warning and the light have faded in, from 0 to 1. */
  alarm = 0;
  light = 0;
  private readonly sheet: Phaser.GameObjects.Image;
  private readonly glare: Phaser.GameObjects.Image;

  constructor(
    private readonly kit: PictureKit,
    private readonly flares: FlareClock,
    private readonly warningSeconds: number,
    private readonly star: () => ScreenSpot,
  ) {
    const { scene, stage, pictures } = kit;
    const sheet = pictures.paintSoft(VIEW.width / 8, VIEW.height / 8, paintSheet);
    this.sheet = stage.addMeasured(
      // Added to the picture like real light, so dark things stay darker than bright ones.
      scene.add.image(0, 0, sheet).setOrigin(0).setScale(8).setScrollFactor(0).setBlendMode('ADD'),
      DEPTH.air - 3,
    );
    this.glare = stage.addMeasured(createGlow(scene, 0xffd9a0).setScrollFactor(0), DEPTH.skyObjects + 1);
    this.show();
  }

  update(seconds: number): void {
    const { stage, left } = this.flares;
    const toward = (now: number, goal: number, speed: number): number =>
      now + (goal - now) * (1 - Math.exp(-speed * seconds));
    const alarm = stage === 'warning' ? 0.35 + 0.65 * (1 - left / this.warningSeconds) : Number(stage === 'here');
    this.alarm = toward(this.alarm, alarm, stage === 'quiet' ? 2.2 : 5);
    // Never a sudden flash: that is unpleasant, and dangerous for some people.
    this.light = toward(this.light, stage === 'here' ? 1 : 0, 4);
    this.show();
  }

  private show(): void {
    const { alarm, light } = this;
    const spot = this.star();
    const size = spot.radius * (2.4 + alarm * 3 + light * 7);
    this.glare
      .setVisible(alarm > 0.01)
      .setPosition(spot.x, spot.y)
      .setDisplaySize(size, size)
      .setAlpha(Math.min(1, alarm * 0.7 + light * 0.3));
    this.sheet.setVisible(alarm > 0.01).setAlpha(alarm * 0.06 + light * (this.kit.isStill() ? 0.3 : 0.5));
  }
}

function paintSheet(context: CanvasRenderingContext2D): void {
  const { width, height } = context.canvas;
  const light = context.createLinearGradient(0, 0, width, height);
  light.addColorStop(0, '#ffe2ae');
  light.addColorStop(0.6, '#f59a5a');
  light.addColorStop(1, '#b8502f');
  context.fillStyle = light;
  context.fillRect(0, 0, width, height);
}

/** A small person below a roof: come here. */
export function paintShadeSign(context: CanvasRenderingContext2D): void {
  context.translate(SHADE_SIGN / 2, SHADE_SIGN / 2);
  context.beginPath();
  context.arc(0, 0, 23, 0, Math.PI * 2);
  context.fillStyle = 'rgba(24, 14, 46, 0.92)';
  context.fill();
  context.lineWidth = 2.5;
  context.strokeStyle = '#e6deff';
  context.stroke();
  context.lineCap = 'round';
  context.lineJoin = 'round';
  context.lineWidth = 4;
  context.beginPath();
  context.moveTo(-13, -4);
  context.lineTo(0, -14);
  context.lineTo(13, -4);
  context.stroke();
  context.fillStyle = '#e6deff';
  context.beginPath();
  context.arc(0, 0, 3.6, 0, Math.PI * 2);
  context.fill();
  context.beginPath();
  context.roundRect(-4.5, 5, 9, 10, 4);
  context.fill();
}
