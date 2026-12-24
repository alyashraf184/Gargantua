import type Phaser from 'phaser';

/**
 * STAND-IN. The landing helper is drawing the real ship in src/art/ship.ts.
 * This one only has to look right from far away: nose to the right, 100 wide.
 */

const KEY = 'space-ship-stand-in';

function drawHull(c: CanvasRenderingContext2D): void {
  const hull = c.createLinearGradient(0, 26, 0, 74);
  hull.addColorStop(0, '#fff1dc');
  hull.addColorStop(0.55, '#e9c9a8');
  hull.addColorStop(1, '#8d5a5c');

  c.fillStyle = '#b8503f';
  c.beginPath();
  c.moveTo(20, 34);
  c.quadraticCurveTo(4, 26, 2, 12);
  c.quadraticCurveTo(26, 14, 44, 32);
  c.moveTo(20, 66);
  c.quadraticCurveTo(4, 74, 2, 88);
  c.quadraticCurveTo(26, 86, 44, 68);
  c.fill();

  c.fillStyle = hull;
  c.beginPath();
  c.moveTo(98, 50);
  c.bezierCurveTo(82, 26, 46, 22, 14, 36);
  c.quadraticCurveTo(8, 50, 14, 64);
  c.bezierCurveTo(46, 78, 82, 74, 98, 50);
  c.fill();

  c.fillStyle = '#c9614a';
  c.beginPath();
  c.moveTo(98, 50);
  c.bezierCurveTo(91, 40, 84, 34, 76, 31);
  c.quadraticCurveTo(82, 50, 76, 69);
  c.bezierCurveTo(84, 66, 91, 60, 98, 50);
  c.fill();

  c.fillStyle = '#2b2340';
  c.beginPath();
  c.arc(55, 48, 10, 0, Math.PI * 2);
  c.fill();
  c.fillStyle = '#ffd99a';
  c.beginPath();
  c.arc(55, 48, 7.2, 0, Math.PI * 2);
  c.fill();
}

/** Adds the ship, nose to the right. Remember to remove its texture at the end. */
export function addShip(scene: Phaser.Scene, length: number): Phaser.GameObjects.Image {
  if (!scene.textures.exists(KEY)) {
    const canvas = scene.textures.createCanvas(KEY, 200, 200);
    if (canvas) {
      canvas.context.scale(2, 2);
      drawHull(canvas.context);
      canvas.refresh();
    }
  }
  return scene.add.image(0, 0, KEY).setDisplaySize(length, length);
}

export function removeShip(scene: Phaser.Scene): void {
  scene.textures.remove(KEY);
}
