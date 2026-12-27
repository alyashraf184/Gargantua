import { addTagged } from '../honest';
import { DEPTH, ringInWorld, type DrawTarget } from '../kit';
import { Random } from '../random';

const TREE = { width: 190, height: 214 };
const TRUNK = '#54407c';
const BARK = '#8d78c0';
const EDGE = '#20123c';
const LEAF = { width: 176, height: 74 };
/** Where the string of a leaf is tied, inside its picture. */
const KNOT = { x: 5, y: 52 };

/** The twigs that hold a leaf: a place in the picture of the tree, and a color. */
const TWIGS = [
  { x: 70, y: 86, color: '#ff8a62', heart: '#ffd9a0' },
  { x: 58, y: 54, color: '#7fe0c0', heart: '#e6fff2' },
  { x: 92, y: 40, color: '#ffc95c', heart: '#fff3cf' },
  { x: 118, y: 22, color: '#d493ff', heart: '#f7e6ff' },
  { x: 138, y: 58, color: '#ff7f9d', heart: '#ffe0e6' },
  { x: 128, y: 92, color: '#8fc6ff', heart: '#eaf6ff' },
  { x: 156, y: 36, color: '#ffa94d', heart: '#fff0cf' },
] as const;

/** A tree that lets its leaves fly like kites, because the wind wants them anyway. */
export const drawKiteTree: DrawTarget = ({ kit, x, y }) => {
  const left = x + 6 - TREE.width / 2;
  const top = y - TREE.height + 12;
  const wood = new Path2D();
  // The trunk holds on tight with its roots, and leans away from the wind.
  wood.moveTo(44, 212);
  wood.bezierCurveTo(66, 196, 64, 150, 70, 112);
  wood.bezierCurveTo(74, 84, 84, 62, 90, 40);
  wood.lineTo(97, 41);
  wood.bezierCurveTo(94, 62, 92, 80, 90, 98);
  wood.bezierCurveTo(104, 74, 110, 48, 116, 22);
  wood.lineTo(123, 24);
  wood.bezierCurveTo(122, 60, 114, 92, 98, 122);
  wood.bezierCurveTo(96, 152, 100, 190, 128, 212);
  wood.bezierCurveTo(108, 210, 98, 206, 90, 200);
  wood.bezierCurveTo(78, 208, 64, 212, 44, 212);
  wood.closePath();
  const twigs = new Path2D();
  for (const [from, to] of [
    [[72, 110], [70, 86]], [[76, 90], [58, 54]], [[104, 104], [138, 58]], [[100, 116], [128, 92]], [[119, 52], [156, 36]],
  ] as const) {
    twigs.moveTo(from[0], from[1]);
    twigs.quadraticCurveTo((from[0] + to[0]) / 2 + 6, (from[1] + to[1]) / 2 + 8, to[0], to[1]);
  }
  const rings = new Path2D();
  rings.moveTo(74, 200);
  rings.bezierCurveTo(82, 160, 80, 130, 90, 100);
  rings.moveTo(92, 196);
  rings.bezierCurveTo(88, 160, 92, 134, 108, 92);
  const outline = new Path2D();
  outline.addPath(wood);
  outline.addPath(twigs);
  addTagged(kit, {
    tag: 'imagined',
    x: left,
    y: top,
    ...TREE,
    depth: DEPTH.targets - 4,
    outline,
    net: rings,
    draw: (context) => {
      context.lineJoin = 'round';
      context.lineCap = 'round';
      for (const [width, color] of [[7.5, EDGE], [4, BARK]] as const) {
        context.lineWidth = width;
        context.strokeStyle = color;
        context.stroke(twigs);
      }
      context.lineWidth = 3.4;
      context.strokeStyle = EDGE;
      context.stroke(wood);
      const bark = context.createLinearGradient(50, 0, 130, 0);
      bark.addColorStop(0, BARK);
      bark.addColorStop(1, TRUNK);
      context.fillStyle = bark;
      context.fill(wood);
      context.lineWidth = 2;
      context.strokeStyle = '#c4b2ec';
      context.globalAlpha = 0.6;
      context.stroke(rings);
    },
  });

  const random = new Random('kite tree');
  const leaves = TWIGS.map(({ x: across, y: down, color, heart }) => ({
    images: addLeaf(kit, color, heart).map((image) => image.setPosition(left + across, top + down)),
    phase: random.between(0, 6),
    size: random.between(0.72, 1),
  }));

  return {
    ring: ringInWorld(x + 40, y - 158, 86),
    update({ time, gust }): void {
      const isStill = kit.isStill();
      leaves.forEach(({ images, phase, size }, i) => {
        const flutter = isStill ? 0 : Math.sin(time * (1.7 + gust * 2.4) + phase) * (0.13 + gust * 0.05);
        // Calm air lets them rise. A gust pulls them out flat.
        const turn = -0.62 + (i % 3) * 0.17 + gust * 0.42 + flutter;
        for (const image of images) image.setRotation(turn).setScale(size);
      });
    },
  };
};

/** One leaf on its string. It flies to the right. */
function addLeaf(kit: Parameters<typeof addTagged>[0], color: string, heart: string): ReturnType<typeof addTagged> {
  const { width, height } = LEAF;
  const string = new Path2D();
  string.moveTo(KNOT.x, KNOT.y);
  string.quadraticCurveTo(58, 62, 98, 36);
  const leaf = (share: number): Path2D => {
    const at = (x: number, y: number): [number, number] => [130 + (x - 130) * share, 32 + (y - 32) * share];
    const path = new Path2D();
    path.moveTo(...at(96, 37));
    path.quadraticCurveTo(...at(118, 6), ...at(168, 12));
    path.quadraticCurveTo(...at(154, 50), ...at(96, 37));
    path.closePath();
    return path;
  };
  const tail = new Path2D();
  tail.moveTo(166, 13);
  tail.quadraticCurveTo(172, 24, 164, 33);
  tail.quadraticCurveTo(158, 42, 168, 50);
  const outline = new Path2D();
  for (const part of [string, leaf(1), tail]) outline.addPath(part);
  const images = addTagged(kit, {
    tag: 'imagined',
    x: 0,
    y: 0,
    width,
    height,
    depth: DEPTH.targets - 3,
    outline,
    net: leaf(0.55),
    draw: (context) => {
      context.lineCap = 'round';
      context.lineJoin = 'round';
      context.lineWidth = 2;
      context.strokeStyle = '#efe6ff';
      context.stroke(string);
      context.lineWidth = 2.6;
      context.strokeStyle = color;
      context.stroke(tail);
      context.lineWidth = 3;
      context.strokeStyle = EDGE;
      context.stroke(leaf(1));
      for (const [share, fill] of [[1, color], [0.72, '#ffffff'], [0.62, color], [0.34, heart]] as const) {
        context.fillStyle = fill;
        context.fill(leaf(share));
      }
    },
  });
  return images.map((image) => image.setOrigin(KNOT.x / width, KNOT.y / height));
}
