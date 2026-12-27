import Phaser from 'phaser';
import { isOverLedge, ledgeY } from '../../logic/terrain';
import { css, rgb } from '../color';
import { makeCrystal, paintCrystal, traceCrystals, type Crystal, type CrystalLook } from '../crystal';
import type { Point } from '../field';
import { addTagged } from '../honest';
import { DEPTH, ringInWorld, type DrawTarget, type TargetSite } from '../kit';
import { Random } from '../random';

/** How far the reef reaches to the left and right of the target. */
const REACH = { left: 190, right: 300 };
const TALLEST = 150;

const TEAL: CrystalLook = { deep: '#0d3145', middle: '#2b9f9c', bright: '#d2fff2', lightFrom: 'left' };
const PURPLE: CrystalLook = { deep: '#33205c', middle: '#9a6ad0', bright: '#f3d9ff', lightFrom: 'left' };

/** A reef of crystals that hum and glow when you come closer. */
export const drawCrystals: DrawTarget = (site) => {
  const { kit, x, y } = site;
  const { scene, stage, pictures } = kit;
  const area = {
    x: x - REACH.left - 60,
    y: y - TALLEST - 30,
    width: REACH.left + REACH.right + 120,
    height: TALLEST + 60,
  };
  const reef = growReef(site, area);
  addTagged(kit, {
    tag: 'imagined',
    ...area,
    depth: DEPTH.targets - 5,
    ...traceCrystals(reef.map(({ crystal }) => crystal)),
    draw: (context) => reef.forEach(({ crystal, look }) => paintCrystal(context, crystal, look)),
  });

  const glowPicture = pictures.paint(256, 256, (context) => {
    const glow = context.createRadialGradient(128, 128, 0, 128, 128, 128);
    glow.addColorStop(0, css(rgb('#62f0dc'), 0.75));
    glow.addColorStop(0.4, css(rgb('#2fa9b8'), 0.28));
    glow.addColorStop(1, css(rgb('#2fa9b8'), 0));
    context.fillStyle = glow;
    context.fillRect(0, 0, 256, 256);
  });
  const glows = [-150, -40, 70, 190, 270].map((offset, i) =>
    stage.addPainted(
      scene.add
        .image(x + offset, y - 34, glowPicture)
        .setBlendMode(Phaser.BlendModes.ADD)
        .setScale(i % 2 ? 1 : 1.35),
      DEPTH.targets - 6,
    ),
  );

  let warmth = 0;
  return {
    ring: ringInWorld(x + 10, y - 44, 74),
    sound: { loop: 'crystals' },
    update({ time, seconds }, closeness): void {
      warmth += (closeness - warmth) * Math.min(1, seconds * 2);
      glows.forEach((glow, i) => {
        const breath = kit.isStill() ? 0.5 : 0.5 + 0.5 * Math.sin(time * 1.4 + i * 1.7);
        glow.setAlpha(0.22 + warmth * 0.4 + breath * 0.16);
      });
    },
  };
};

/** Decides where crystals stand. Small ones in front, tall ones where there is room. */
function growReef({ kit, x }: TargetSite, area: Point): { crystal: Crystal; look: CrystalLook }[] {
  const { terrain, planet } = kit;
  const random = new Random('crystal reef');
  const reef: { crystal: Crystal; look: CrystalLook }[] = [];
  for (let row = 0; row < 3; row++) {
    for (let at = x - REACH.left; at < x + REACH.right; at += random.between(9, 25)) {
      const ground = terrain.groundY(at);
      const roof = planet.layout.ledges
        .filter((ledge) => isOverLedge(ledge, at, 24))
        .map((ledge) => ledgeY(ledge, at) + 42)
        .filter((height) => height < ground);
      const room = Math.min(TALLEST, ...roof.map((height) => ground - height));
      const height = room * random.between(0.22, 1) * (1 - row * 0.26);
      const foot = { x: at - area.x, y: ground - area.y + 5 };
      const crystal = makeCrystal(random, foot, height, random.between(0.08, 0.14), 0.42);
      reef.push({ crystal, look: random.chance(0.22) ? PURPLE : TEAL });
    }
  }
  return reef;
}
