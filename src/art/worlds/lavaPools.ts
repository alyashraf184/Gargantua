import Phaser from 'phaser';
import { css, rgb } from '../color';
import { addTagged } from '../honest';
import { DEPTH, type ArtKit, type Living, type Moment } from '../kit';

/** Lava at the bottom of the cracks, and its light on the air above. */
export function addLavaPools(kit: ArtKit): Living {
  const { scene, stage, pictures, planet, terrain } = kit;
  const halo = pictures.paint(256, 256, (context) => {
    const light = context.createRadialGradient(128, 128, 0, 128, 128, 128);
    light.addColorStop(0, css(rgb('#ffb44a'), 0.85));
    light.addColorStop(0.35, css(rgb('#ff7a26'), 0.35));
    light.addColorStop(1, css(rgb('#ff5a14'), 0));
    context.fillStyle = light;
    context.fillRect(0, 0, 256, 256);
  });
  const halos = planet.layout.pools.map(({ from, to, y }) => {
    // Wider than the crack, so no gap shows next to its crumbled walls.
    const width = to - from + 16;
    const height = terrain.groundY((from + to) / 2) - y + 12;
    const surface = new Path2D();
    surface.rect(1, 3, width - 2, height - 4);
    addTagged(kit, {
      tag: 'imagined',
      x: from - 8,
      y: y - 3,
      width,
      height,
      depth: DEPTH.land - 1,
      outline: surface,
      draw: (context) => {
        const melt = context.createLinearGradient(0, 0, 0, height);
        melt.addColorStop(0, '#fff6b8');
        melt.addColorStop(0.18, '#ffc94e');
        melt.addColorStop(0.6, '#ff8426');
        melt.addColorStop(1, '#c93c10');
        context.fillStyle = melt;
        context.fill(surface);
      },
    });
    return stage.addPainted(
      scene.add
        .image((from + to) / 2, y - 6, halo)
        .setDisplaySize((to - from) * 4.2, 210)
        .setBlendMode(Phaser.BlendModes.ADD),
      DEPTH.targets + 1,
    );
  });
  return {
    update({ time }: Moment): void {
      halos.forEach((image, i) => {
        const breath = kit.isStill() ? 0 : Math.sin(time * 1.6 + i * 1.3) + Math.sin(time * 3.7 + i);
        image.setAlpha(0.62 + breath * 0.07);
      });
    },
  };
}
