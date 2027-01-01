import type { Camp } from '../../data/camps';
import { css, rgb } from '../color';
import { DEPTH, type ArtKit } from '../kit';
import { SOILS } from '../life/footprints';

/** Steps of a calm walk, in pixels. Her boots were a little larger than yours. */
const STRIDE = 27;
/** They begin next to the rug, and this far away from it, they get lost. */
const BEGINS = 100;
const ENDS = 1500;
/** Around the ship, the engine has blown them away. */
const BLOWN_AWAY = 120;
const STEEP = 7;

/**
 * The footprints of Lima. On planets that probably have no air, nothing blows them away. On
 * our Moon it is the same: the prints of the astronauts are still there. So after forty years,
 * you can see where she walked.
 */
export function addOldPrints({ planet, pictures, scene, stage, terrain }: ArtKit, camp: Camp): void {
  const soil = SOILS[planet.terrain];
  if (!soil) return;
  const name = pictures.paint(20, 9, (pen) => {
    for (const [color, solid, shift] of [[soil.light, 0.6, 1.2], [soil.dark, 0.85, 0]] as const) {
      pen.fillStyle = css(rgb(color), solid);
      pen.beginPath();
      pen.ellipse(12.4, 3.4 + shift, 6, 2, 0, 0, Math.PI * 2);
      pen.ellipse(3.6, 3.4 + shift, 2.5, 1.8, 0, 0, Math.PI * 2);
      pen.fill();
    }
  });
  const { shipX, width, stones } = planet.layout;
  const isFree = (x: number): boolean =>
    Math.abs(x - shipX) > BLOWN_AWAY && !stones.some((stone) => Math.abs(stone.x - x) < stone.width / 2);
  for (const way of [-1, 1] as const) {
    for (let away = BEGINS; away < ENDS; away += STRIDE) {
      const x = camp.x + way * away;
      if (x < 30 || x > width - 30) break;
      const [before, after] = [terrain.groundY(x - 9), terrain.groundY(x + 9)];
      // She jumped over the gaps. From there on, nobody knows where she went.
      if (Math.abs(after - before) > STEEP * 2) break;
      if (!isFree(x) || Math.abs(after - before) > STEEP) continue;
      const fades = Math.min(1, (ENDS - away) / 500);
      // One foot is a bit farther away from you than the other.
      const side = Math.round(away / STRIDE) % 2 === 0 ? 1.4 : -0.8;
      stage.addPainted(
        scene.add
          .image(x, terrain.groundY(x) + 2.6 + side, name)
          .setRotation(Math.atan2(after - before, 18))
          .setFlipX(way < 0)
          .setAlpha(0.62 * fades),
        DEPTH.onLand - 1,
      );
    }
  }
}
