import { DEPTH, type ArtKit } from '../kit';
import { METAL, plate, polygon, rod } from '../props';
import { Figure } from './figure';

/** A thick battery with a glowing window. */
export function addPowerCell(kit: ArtKit): Figure {
  const width = 36;
  const height = 48;
  const body = new Path2D();
  body.roundRect(5, 9, 26, 34, 6);
  const cap = new Path2D();
  cap.roundRect(12, 3, 12, 7, 2);
  const spark = polygon([[20, 15], [12, 28], [18, 28], [15, 38], [25, 24], [19, 24]]);
  const outline = new Path2D();
  outline.addPath(body);
  outline.addPath(cap);
  return new Figure(kit, {
    width,
    height,
    depth: DEPTH.targets + 2,
    outline,
    net: spark,
    draw: (context) => {
      plate(context, cap, METAL.shade);
      const shell = context.createLinearGradient(5, 0, 31, 0);
      shell.addColorStop(0, '#d8fff4');
      shell.addColorStop(0.4, METAL.lamp);
      shell.addColorStop(1, '#2f8f8a');
      plate(context, body, shell);
      context.fillStyle = METAL.trim;
      context.fillRect(6, 12, 24, 4);
      context.fillRect(6, 37, 24, 4);
      context.fillStyle = METAL.outline;
      context.fill(spark);
    },
  });
}

/** One piece of a big golden mirror, with six corners like those of the Webb telescope. */
export function addMirror(kit: ArtKit): Figure {
  const size = 50;
  const corners = (share: number): [number, number][] =>
    Array.from({ length: 6 }, (_, i) => {
      const angle = (i / 6) * Math.PI * 2;
      return [size / 2 + Math.cos(angle) * 21 * share, size / 2 + Math.sin(angle) * 21 * share];
    });
  const edge = polygon(corners(1));
  const shine = polygon([[15, 27], [27, 13], [32, 16], [18, 34]]);
  return new Figure(kit, {
    width: size,
    height: size,
    depth: DEPTH.targets + 2,
    outline: edge,
    net: polygon(corners(0.6)),
    draw: (context) => {
      const gold = context.createLinearGradient(8, 6, 42, 44);
      gold.addColorStop(0, '#fff2c0');
      gold.addColorStop(0.45, '#f2bd55');
      gold.addColorStop(1, '#b8742c');
      plate(context, edge, gold);
      context.fillStyle = 'rgba(255, 255, 255, 0.55)';
      context.fill(shine);
    },
  });
}

/** A round bottle full of something very cold. */
export function addCoolingCell(kit: ArtKit): Figure {
  const width = 40;
  const height = 50;
  const flask = new Path2D();
  flask.arc(20, 29, 16, 0, Math.PI * 2);
  const neck = new Path2D();
  neck.roundRect(14, 4, 12, 11, 3);
  const flake = new Path2D();
  for (let i = 0; i < 3; i++) {
    const [dx, dy] = [Math.cos((i * Math.PI) / 3) * 10, Math.sin((i * Math.PI) / 3) * 10];
    flake.moveTo(20 - dx, 29 - dy);
    flake.lineTo(20 + dx, 29 + dy);
  }
  const outline = new Path2D();
  outline.addPath(flask);
  outline.addPath(neck);
  return new Figure(kit, {
    width,
    height,
    depth: DEPTH.targets + 2,
    outline,
    net: flake,
    draw: (context) => {
      plate(context, neck, METAL.trim);
      const cold = context.createRadialGradient(15, 23, 2, 20, 29, 17);
      cold.addColorStop(0, '#f4feff');
      cold.addColorStop(0.5, '#8fdcf5');
      cold.addColorStop(1, '#2f7fb8');
      plate(context, flask, cold);
      context.lineCap = 'round';
      context.lineWidth = 2.6;
      context.strokeStyle = '#ffffff';
      context.stroke(flake);
    },
  });
}

export const BLADE_LENGTH = 84;

/** One blade of a windmill. It grows up from the middle of the wheel. */
export function bladeShape(): Path2D {
  const blade = new Path2D();
  blade.moveTo(-4, 0);
  blade.bezierCurveTo(-20, -BLADE_LENGTH * 0.3, -12, -BLADE_LENGTH * 0.75, -5, -BLADE_LENGTH);
  blade.quadraticCurveTo(0, -BLADE_LENGTH - 4, 3, -BLADE_LENGTH);
  blade.bezierCurveTo(8, -BLADE_LENGTH * 0.6, 6, -BLADE_LENGTH * 0.3, 4, 0);
  blade.closePath();
  return blade;
}

/** A blade that the storm has carried away. It lies at an angle, so it is easy to spot. */
export function addBlade(kit: ArtKit): Figure {
  const size = 78;
  const place = new DOMMatrix().translate(14, size - 12).rotate(43).scale(0.92);
  const blade = new Path2D();
  blade.addPath(bladeShape(), place);
  const band = new Path2D();
  band.rect(-12, -BLADE_LENGTH * 0.86, 22, 9);
  const stripe = new Path2D();
  stripe.addPath(band, place);
  return new Figure(kit, {
    width: size,
    height: size,
    depth: DEPTH.targets + 2,
    outline: blade,
    net: stripe,
    draw: (context) => {
      const shell = context.createLinearGradient(14, size, size, 14);
      shell.addColorStop(0, METAL.shade);
      shell.addColorStop(1, '#ffffff');
      plate(context, blade, shell);
      context.clip(blade);
      context.fillStyle = METAL.trim;
      context.fill(stripe);
    },
  });
}

/** One of the three lamps of the lighthouse. It still shines, all alone. */
export function addLamp(kit: ArtKit): Figure {
  const [width, height] = [40, 54];
  const middle = width / 2;
  const bulb = new Path2D();
  bulb.moveTo(middle - 6, 36);
  bulb.bezierCurveTo(middle - 7, 30, middle - 15, 27, middle - 15, 18);
  bulb.arc(middle, 18, 15, Math.PI, 0);
  bulb.bezierCurveTo(middle + 15, 27, middle + 7, 30, middle + 6, 36);
  bulb.closePath();
  const socket = new Path2D();
  socket.roundRect(middle - 7, 36, 14, 13, 3);
  const wire = polygon([[middle - 4, 35], [middle - 6, 20], [middle - 2, 25], [middle, 18], [middle + 2, 25], [middle + 6, 20], [middle + 4, 35]], false);
  const outline = new Path2D();
  for (const part of [bulb, socket]) outline.addPath(part);
  return new Figure(kit, {
    width,
    height,
    depth: DEPTH.targets + 2,
    outline,
    net: wire,
    draw: (context) => {
      const glass = context.createRadialGradient(middle, 19, 1, middle, 19, 17);
      glass.addColorStop(0, '#ffffff');
      glass.addColorStop(0.45, '#ffeeb0');
      glass.addColorStop(1, '#ffc65c');
      plate(context, bulb, glass);
      plate(context, socket, METAL.shade);
      context.lineWidth = 1.8;
      context.strokeStyle = '#d9772f';
      context.stroke(wire);
      context.strokeStyle = METAL.dark;
      context.stroke(polygon([[middle - 6, 41], [middle + 6, 40]], false));
      context.stroke(polygon([[middle - 6, 45], [middle + 6, 44]], false));
    },
  });
}

/** A part of the big sail: a folded piece of golden foil, held together by a strap. */
export function addFoil(kit: ArtKit): Figure {
  const [width, height] = [64, 50];
  const sheet = polygon([[6, 14], [22, 5], [38, 11], [57, 6], [59, 34], [43, 45], [24, 39], [8, 44]]);
  const folds = new Path2D();
  for (const [from, to] of [[[22, 5], [24, 39]], [[38, 11], [43, 45]]] as const) folds.addPath(polygon([from, to], false));
  const strap = polygon([[4, 23], [60, 17], [60, 25], [4, 31]]);
  const outline = new Path2D();
  outline.addPath(sheet);
  return new Figure(kit, {
    width,
    height,
    depth: DEPTH.targets + 2,
    outline,
    net: folds,
    draw: (context) => {
      const gold = context.createLinearGradient(6, 6, 58, 44);
      gold.addColorStop(0, '#fff3c4');
      gold.addColorStop(0.4, '#ffc65c');
      gold.addColorStop(1, '#c9772f');
      plate(context, sheet, gold);
      context.save();
      context.clip(sheet);
      // Every second fold lies in the shade.
      context.fillStyle = 'rgba(120, 52, 30, 0.35)';
      context.fill(polygon([[22, 0], [38, 0], [43, 50], [24, 50]]));
      context.fillStyle = METAL.dark;
      context.fill(strap);
      context.restore();
      context.lineWidth = 2;
      context.strokeStyle = METAL.outline;
      context.stroke(folds);
    },
  });
}

/**
 * A golden bell.
 *
 * @param hangsFrom the point it turns around: its own middle, or the hook it hangs on
 */
export function addBell(
  kit: ArtKit,
  { depth = DEPTH.targets + 2, hangsFrom = 'middle' }: { depth?: number; hangsFrom?: 'middle' | 'top' } = {},
): Figure {
  const [width, height] = [52, 58];
  const middle = width / 2;
  const bell = new Path2D();
  bell.moveTo(middle - 7, 12);
  bell.bezierCurveTo(middle - 17, 16, middle - 13, 34, middle - 21, 42);
  bell.quadraticCurveTo(middle, 50, middle + 21, 42);
  bell.bezierCurveTo(middle + 13, 34, middle + 17, 16, middle + 7, 12);
  bell.quadraticCurveTo(middle, 7, middle - 7, 12);
  bell.closePath();
  const ring = new Path2D();
  ring.arc(middle, 7, 4.5, 0, Math.PI * 2);
  const clapper = new Path2D();
  clapper.arc(middle, 48, 5.5, 0, Math.PI * 2);
  const stripes = new Path2D();
  for (const [y, half] of [[21, 13], [36, 16]] as const) {
    stripes.moveTo(middle - half, y);
    stripes.quadraticCurveTo(middle, y + 6, middle + half, y);
  }
  const outline = new Path2D();
  for (const part of [bell, clapper]) outline.addPath(part);
  return new Figure(kit, {
    width,
    height,
    pivot: { x: middle, y: hangsFrom === 'top' ? 5 : height / 2 },
    depth,
    outline,
    net: stripes,
    draw: (context) => {
      context.lineWidth = 3;
      context.strokeStyle = METAL.outline;
      context.stroke(ring);
      plate(context, clapper, METAL.shade);
      const gold = context.createLinearGradient(middle - 20, 0, middle + 20, 0);
      gold.addColorStop(0, '#fff4c8');
      gold.addColorStop(0.35, '#ffcb62');
      gold.addColorStop(1, '#b86a34');
      plate(context, bell, gold);
      context.lineWidth = 2.4;
      context.strokeStyle = '#8f4a2c';
      context.stroke(stripes);
    },
  });
}

/** A horn to listen with, like the ones that people held to their ears long ago. */
export function addHorn(
  kit: ArtKit,
  { depth = DEPTH.targets + 2, standsOn = 'middle' }: { depth?: number; standsOn?: 'middle' | 'pipe' } = {},
): Figure {
  const [width, height] = [58, 60];
  const middle = width / 2;
  const cone = new Path2D();
  cone.moveTo(middle - 4, 54);
  cone.bezierCurveTo(middle - 5, 34, middle - 10, 24, middle - 24, 13);
  cone.quadraticCurveTo(middle, 22, middle + 24, 13);
  cone.bezierCurveTo(middle + 10, 24, middle + 5, 34, middle + 4, 54);
  cone.closePath();
  const mouth = new Path2D();
  mouth.ellipse(middle, 13, 24, 8, 0, 0, Math.PI * 2);
  const ribs = new Path2D();
  for (const [x, to] of [[-13, -2], [0, 0], [13, 2]] as const) {
    ribs.moveTo(middle + x, 20);
    ribs.quadraticCurveTo(middle + x * 0.4, 32, middle + to, 52);
  }
  const outline = new Path2D();
  for (const part of [cone, mouth]) outline.addPath(part);
  return new Figure(kit, {
    width,
    height,
    pivot: { x: middle, y: standsOn === 'pipe' ? 54 : height / 2 },
    depth,
    outline,
    net: ribs,
    draw: (context) => {
      const brass = context.createLinearGradient(middle - 22, 0, middle + 22, 0);
      brass.addColorStop(0, '#fff0b8');
      brass.addColorStop(0.4, '#f0b84e');
      brass.addColorStop(1, '#a85c34');
      plate(context, cone, brass);
      context.lineWidth = 1.6;
      context.strokeStyle = 'rgba(120, 60, 36, 0.5)';
      context.stroke(ribs);
      plate(context, mouth, '#5c3240');
      context.lineWidth = 2.4;
      context.strokeStyle = '#ffe29a';
      context.beginPath();
      context.ellipse(middle, 13, 21.5, 6, 0, 0.1 * Math.PI, 0.9 * Math.PI);
      context.stroke();
    },
  });
}

/** The colors of the ship: cream and turquoise. Copper would get lost in the orange heat of the blue planet. */
export const WIND_CUP = {
  back: [[0, '#fffaf0'], [0.45, '#f4e9d8'], [0.5, '#4fc4b8'], [1, '#1f7f88']],
  front: '#5fd0c4',
  inside: '#5c2a36',
} as const;

/** One cup of the wind meter, on a piece of its arm. */
export function addCup(kit: ArtKit): Figure {
  const [width, height] = [62, 46];
  const cup = new Path2D();
  cup.arc(28, 23, 18, Math.PI / 2, Math.PI * 1.5);
  cup.closePath();
  const mouth = new Path2D();
  mouth.ellipse(28, 23, 6, 18, 0, 0, Math.PI * 2);
  const outline = new Path2D();
  outline.addPath(polygon([[28, 23], [56, 23]], false));
  outline.addPath(cup);
  outline.addPath(mouth);
  return new Figure(kit, {
    width,
    height,
    depth: DEPTH.targets + 2,
    outline,
    draw: (context) => {
      const enamel = context.createLinearGradient(0, 5, 0, 41);
      for (const [at, color] of WIND_CUP.back) enamel.addColorStop(at, color);
      plate(context, cup, enamel);
      plate(context, mouth, WIND_CUP.inside);
      rod(context, { x: 30, y: 23 }, { x: 55, y: 23 }, 4, METAL.shell);
    },
  });
}
