import type Phaser from 'phaser';
import type { Planet } from '../data/types';
import type { Terrain } from '../logic/terrain';

/** Plain shapes that stand in for the real art while movement is being tuned. */
export function drawGrayBox(
  scene: Phaser.Scene,
  planet: Planet,
  terrain: Terrain,
): Phaser.GameObjects.Graphics {
  const { layout } = planet;
  const g = scene.add.graphics();

  g.fillStyle(0x4a4a55).beginPath().moveTo(0, layout.height);
  for (let x = 0; x <= layout.width; x += 4) {
    for (const cliff of terrain.cliffs) {
      if (cliff.x > x - 4 && cliff.x <= x) g.lineTo(cliff.x, terrain.groundY(cliff.x - 0.01));
    }
    g.lineTo(x, terrain.groundY(Math.min(x, layout.width - 0.01)));
  }
  g.lineTo(layout.width, layout.height).closePath().fillPath();

  for (const { from, to } of layout.harsh) {
    g.fillStyle(0xff5544, 0.08).fillRect(from, 0, to - from, layout.height);
  }
  for (const { from, to } of layout.shelters) {
    g.fillStyle(0x44aaff, 0.18).fillRect(from, 0, to - from, layout.height);
  }
  for (const pool of layout.pools) {
    g.fillStyle(0xff8800).fillRect(pool.from, pool.y, pool.to - pool.from, 60);
  }
  g.lineStyle(8, 0x9a9aa8);
  for (const ledge of layout.ledges) {
    g.lineBetween(ledge.x, ledge.y + 4, ledge.x + ledge.width, ledge.y - (ledge.rise ?? 0) + 4);
  }
  for (const target of planet.targets) {
    const y = target.y ?? terrain.groundY(target.x);
    g.fillStyle(target.find === 'easy' ? 0x66dd88 : 0xffdd55).fillCircle(target.x, y - 30, 14);
  }
  const shipY = terrain.groundY(layout.shipX);
  g.fillStyle(0xdddddd).fillRect(layout.shipX - 60, shipY - 110, 120, 110);
  return g;
}
