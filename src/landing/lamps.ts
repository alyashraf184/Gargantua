import Phaser from 'phaser';
import { createGlow } from '../art/glow';
import { DETAIL, paintTexture, placePicture, type Pen } from '../art/paintTexture';
import { KIT } from '../art/shipParts/colors';
import { LANDING } from '../config/tuning';

const LAMP = { width: 30, height: 42, originX: 15, originY: 40 };
const BEAM = { width: 64, height: 512, originX: 32, originY: 512 };
/** The beams reach this high, so you can see them long before the ground. */
const BEAM_HEIGHT = 1150;

/** Two little lamps that went down ahead of the ship, to mark a good flat spot. */
export class Lamps {
  private readonly lights: { glow: Phaser.GameObjects.Image; beam: Phaser.GameObjects.Image }[];
  private seconds = 0;

  constructor(scene: Phaser.Scene) {
    const color = Phaser.Display.Color.HexStringToColor(KIT.lamp).color;
    const beamKey = paintTexture(scene, 'landing-beam', BEAM, paintBeam);
    const lampKey = paintTexture(scene, 'landing-lamp', LAMP, paintLamp);
    this.lights = [-1, 1].map((side) => {
      const x = side * LANDING.lightsHalfWidth;
      const beam = placePicture(scene, beamKey, BEAM, x, -26).setTint(color).setBlendMode(Phaser.BlendModes.ADD);
      beam.scaleY = BEAM_HEIGHT / BEAM.height / DETAIL;
      const glow = createGlow(scene, color, x, -27);
      for (const part of [beam, glow, placePicture(scene, lampKey, LAMP, x, 0)]) scene.add.existing(part);
      return { glow, beam };
    });
  }

  /** The two lamps breathe slowly, one after the other. */
  update(seconds: number, calm: boolean): void {
    this.seconds += seconds;
    this.lights.forEach(({ glow, beam }, i) => {
      const breath = calm ? 0.7 : 0.62 + 0.38 * Math.sin(this.seconds * 1.6 + i * Math.PI);
      glow.setAlpha(0.35 + breath * 0.4).setScale((0.8 + breath * 0.25) / DETAIL);
      beam.setAlpha(0.1 + breath * 0.13);
    });
  }
}

function paintBeam(pen: Pen): void {
  const { width, height } = pen.canvas;
  const image = pen.createImageData(width, height);
  for (let y = 0; y < height; y++) {
    const up = 1 - y / height;
    // Narrow at the lamp, wider and fainter toward the sky.
    const halfWidth = width * (0.05 + 0.3 * up);
    const strength = (1 - up) ** 1.3 * (0.35 + 0.65 * (1 - up));
    for (let x = 0; x < width; x++) {
      const across = (x - width / 2) / halfWidth;
      image.data.set([255, 255, 255, 255 * strength * Math.exp(-2.4 * across ** 2)], (y * width + x) * 4);
    }
  }
  pen.putImageData(image, 0, 0);
}

function paintLamp(pen: Pen): void {
  pen.lineCap = 'round';
  pen.strokeStyle = KIT.outline;
  pen.lineWidth = 2;
  for (const foot of [-8, 0, 8]) {
    pen.beginPath();
    pen.moveTo(0, -18);
    pen.lineTo(foot, 0);
    pen.stroke();
  }
  pen.fillStyle = '#effffb';
  pen.beginPath();
  pen.roundRect(-4.5, -33, 9, 13, 4);
  pen.fill();
  pen.fillStyle = KIT.trim;
  pen.lineWidth = 1;
  for (const [y, width] of [[-21, 13], [-35.5, 11]] as const) {
    pen.beginPath();
    pen.roundRect(-width / 2, y, width, 3.6, 1.6);
    pen.fill();
    pen.stroke();
  }
}
