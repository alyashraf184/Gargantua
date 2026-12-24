import Phaser from 'phaser';
import { paintTexture, placePicture, type Pen, type PictureSize } from './paintTexture';

const GLOW: PictureSize = { width: 128, height: 128, originX: 64, originY: 64 };

/** A round, soft light of any color. It brightens whatever is behind it. */
export function createGlow(scene: Phaser.Scene, color: number, x = 0, y = 0): Phaser.GameObjects.Image {
  return placePicture(scene, paintTexture(scene, 'soft-glow', GLOW, paintGlow), GLOW, x, y)
    .setTint(color)
    .setBlendMode(Phaser.BlendModes.ADD);
}

/** Painted white, so that it can be given any color later. */
function paintGlow(pen: Pen): void {
  const radius = GLOW.originX;
  const light = pen.createRadialGradient(0, 0, 0, 0, 0, radius);
  const steps = [[0, 1], [0.18, 0.62], [0.45, 0.2], [0.75, 0.045], [1, 0]] as const;
  for (const [at, solid] of steps) light.addColorStop(at, `rgba(255, 255, 255, ${solid})`);
  pen.fillStyle = light;
  pen.fillRect(-radius, -radius, radius * 2, radius * 2);
}
