import { mixColors, rgb, type Rgb } from './color';
import type { Area, Field } from './field';
import { Noise } from './noise';
import { Random } from './random';

/**
 * The look of the whole game: every rock, planet and hill is painted like a cut
 * and polished agate, a stone made of fine wavy bands.
 *
 * The recipe: find out how deep a pixel is inside the shape, wobble that depth a
 * little with smooth noise, and look up the wobbled depth in a list of layers.
 */
export interface AgateLook {
  seed: string;
  /** Colors of the layers from the edge inward. They repeat, with variations. */
  layers: readonly string[];
  /** Thinnest and thickest layer, in pixels. */
  thickness: readonly [thin: number, thick: number];
  /** The fine bright lines between some layers. */
  seam: string;
  /** 0: seams go dark like the rest. 1: they glow by themselves, like lava. */
  seamGlow: number;
  /** Dust, snow or ash. It only lies on surfaces that face up. */
  crust: string;
  crustDepth: number;
  /** Width of the bright line where starlight catches the edge. */
  rim: number;
  /** How far walls crumble back from their straight line, in pixels. */
  crumble: number;
  /** What everything fades into, far below. */
  deep: string;
  deepAt: number;
  /** How far the layers wander up and down, and how wide those waves are. */
  waves: { height: number; width: number };
  /**
   * 0, or left out: the layers follow the edge, like those of an onion.
   * 1: they run straight through the whole stone, like those of a cake.
   */
  across?: number;
  /** Rings around hidden centers, like the "eyes" in a real agate. */
  eyes?: { every: number; radius: number; rings: number };
  light: {
    color: string;
    /** Direction toward the star. Right is +x and up is -y. */
    x: number;
    y: number;
    strength: number;
  };
  /** Changes the colors from place to place, for example from day to night. */
  tint?: (x: number, y: number) => Rgb;
}

/** Steps per pixel of depth in the list of layers. */
const FINENESS = 4;
/** The list repeats after this many steps. A power of two makes that cheap. */
const LIST_LENGTH = 8192;
/** The layer list starts this far above the edge, because waves can reach up. */
const HEAD_START = 200;
/** A tile of tiny brightness changes, like the grain of printed paper. */
const GRAIN_SIZE = 128;
const grainRandom = new Random('grain');
const GRAIN = Float32Array.from({ length: GRAIN_SIZE ** 2 }, () => grainRandom.between(-4.5, 4.5));
const NO_TINT: Rgb = [1, 1, 1];
/** Layers turn around corners in a curve of about this size, in pixels. */
const ROUNDING = 28;

/**
 * Paints one part of a shape. The part must start on a whole cell of the field,
 * so its distance from the field's corner should be a multiple of 4.
 */
export type PaintPart = (context: CanvasRenderingContext2D, part: Area) => void;

/** One kind of stone. Use the same one for many shapes to save time. */
export class Agate {
  private readonly layerList: Float32Array;

  constructor(private readonly look: AgateLook) {
    this.layerList = makeLayerList(look);
  }

  /** Gets everything ready to paint one shape. */
  cut(shape: Field): PaintPart {
    const facing = findFacing(shape, this.look);
    const field = crumble(shape, facing, this.look);
    const map: StoneMap = { field, ...facing, places: findPlaces(field, this.look) };
    return (context, part) => this.paint(map, context, part);
  }

  /** Sets every dot by itself. On a large screen, the picture has more dots than the part has pixels. */
  private paint(map: StoneMap, context: CanvasRenderingContext2D, part: Area): void {
    const { look, layerList } = this;
    const { field, places, lights, ups } = map;
    const { cell, columns, rows, depths } = field;
    const { width, height } = context.canvas;
    const sharpness = context.getTransform().a;
    const cellDots = cell * sharpness;
    const image = context.createImageData(width, height);
    const pixels = image.data;
    const crust = rgb(look.crust);
    const deep = rgb(look.deep);
    const glow = rgb(look.light.color).map((value) => value * look.light.strength);
    const firstColumn = Math.round((part.x - field.area.x) / cell);
    const firstRow = Math.round((part.y - field.area.y) / cell);

    for (let cellY = 0; cellY * cellDots < height; cellY++) {
      const row = firstRow + cellY;
      if (row < 0 || row >= rows - 1) continue;
      const firstY = Math.ceil(cellY * cellDots);
      const endY = Math.min(height, Math.ceil((cellY + 1) * cellDots));
      for (let cellX = 0; cellX * cellDots < width; cellX++) {
        const column = firstColumn + cellX;
        if (column < 0 || column >= columns - 1) continue;

        // The four corners of this cell.
        const a = row * columns + column;
        const b = a + 1;
        const c = a + columns;
        const d = c + 1;
        if (depths[a] < -1 && depths[b] < -1 && depths[c] < -1 && depths[d] < -1) continue;
        const tint = look.tint?.(part.x + cellX * cell, part.y + cellY * cell) ?? NO_TINT;
        const dustiness = clamp(ups[a] * 1.7 - 0.3) * 0.85;
        const firstX = Math.ceil(cellX * cellDots);
        const endX = Math.min(width, Math.ceil((cellX + 1) * cellDots));

        for (let y = firstY; y < endY; y++) {
          const v = y / cellDots - cellY;
          const depthLeft = depths[a] + (depths[c] - depths[a]) * v;
          const depthRight = depths[b] + (depths[d] - depths[b]) * v;
          const placeLeft = places[a] + (places[c] - places[a]) * v;
          const placeRight = places[b] + (places[d] - places[b]) * v;
          const lightLeft = lights[a] + (lights[c] - lights[a]) * v;
          const lightRight = lights[b] + (lights[d] - lights[b]) * v;

          for (let x = firstX; x < endX; x++) {
            const u = x / cellDots - cellX;
            const depth = depthLeft + (depthRight - depthLeft) * u;
            // The very edge is half see-through, so that it does not look like stairs.
            const solid = depth * sharpness + 0.5;
            if (solid <= 0) continue;
            const place = placeLeft + (placeRight - placeLeft) * u;
            const light = lightLeft + (lightRight - lightLeft) * u;

            const step = (((place + HEAD_START) * FINENESS) & (LIST_LENGTH - 1)) * 4;
            const selfLit = layerList[step + 3];

            // The dusty edge follows the surface. The layers below it wander.
            const crustEnd = look.crustDepth + (place - depth) * 0.12;
            const dust = clamp((crustEnd - depth) / 3 + 0.5) * dustiness;
            const fade = clamp(depth / look.deepAt) * (1 - selfLit);
            const nearEdge = depth < 90 ? 1 - depth / 90 : 0;
            const rim = depth < look.rim ? 1 - Math.max(0, depth) / look.rim : 0;
            const shine = Math.max(0, light) * (rim * 0.75 + nearEdge * nearEdge * 0.3);
            const shade = (1 + Math.min(0, light) * nearEdge * 0.45) * (1 - fade * 0.25);
            const speck = GRAIN[(y % GRAIN_SIZE) * GRAIN_SIZE + (x % GRAIN_SIZE)];

            const at = (y * width + x) * 4;
            for (let channel = 0; channel < 3; channel++) {
              const stone = layerList[step + channel];
              const dusty = stone + (crust[channel] - stone) * dust;
              const faded = dusty + (deep[channel] - dusty) * fade * 0.85;
              const tinted = faded * shade * (tint[channel] + (1 - tint[channel]) * selfLit);
              pixels[at + channel] = tinted + glow[channel] * shine + speck;
            }
            pixels[at + 3] = clamp(solid) * 255;
          }
        }
      }
    }
    context.putImageData(image, 0, 0);
  }
}

/** What the painter knows about every cell of a shape. */
interface StoneMap extends Facing {
  field: Field;
  /** The wobbled depth, which decides the layer. */
  places: Float32Array;
}

interface Facing {
  /** How directly the nearest edge faces the star: 1 toward it, -1 away. */
  lights: Float32Array;
  /** The same for facing up. */
  ups: Float32Array;
}

function clamp(value: number): number {
  return value < 0 ? 0 : value > 1 ? 1 : value;
}

/** Red, green, blue and "glows by itself" for every step of depth. */
function makeLayerList(look: AgateLook): Float32Array {
  const random = new Random(`${look.seed} layers`);
  const list = new Float32Array(LIST_LENGTH * 4);
  const colors = look.layers.map(rgb);
  const seam = rgb(look.seam);
  const [thin, thick] = look.thickness;

  let step = 0;
  let number = 0;
  while (step < LIST_LENGTH) {
    // Squaring makes thin layers common and thick ones special.
    const thickness = thin + (thick - thin) * random.next() ** 2;
    const length = Math.max(2, Math.round(thickness * FINENESS));
    const color = colors[number % colors.length];
    const next = colors[(number + 1) % colors.length];
    const start = mixColors(color, next, random.between(0, 0.35));
    const end = mixColors(color, next, random.between(0.2, 0.75));
    const seamWidth = random.chance(0.45) ? random.between(1.5, 2.3) * FINENESS : 0;
    const seamStrength = random.between(0.35, 0.95);

    for (let i = 0; i < length && step < LIST_LENGTH; i++, step++) {
      const inSeam = i < seamWidth ? Math.sin(((i + 0.5) / seamWidth) * Math.PI) * seamStrength : 0;
      const layer = mixColors(start, end, i / length);
      const [red, green, blue] = mixColors(layer, seam, inSeam);
      list.set([red, green, blue, inSeam * look.seamGlow], step * 4);
    }
    number++;
  }
  return softened(list);
}

/** Lets neighboring layers melt together a tiny bit. A sudden change would look like stairs. */
function softened(list: Float32Array): Float32Array {
  const shares = [1, 2, 3, 2, 1];
  const total = shares.reduce((sum, share) => sum + share);
  return list.map((_, at) => {
    let sum = 0;
    shares.forEach((share, i) => {
      sum += share * list[(at + (i - 2) * 4 + list.length) % list.length];
    });
    return sum / total;
  });
}

function findPlaces(field: Field, look: AgateLook): Float32Array {
  const { area, cell, columns, rows, depths } = field;
  const noise = new Noise(`${look.seed} waves`);
  const places = new Float32Array(columns * rows);
  const rounded = blur(field, ROUNDING);
  const eyes = placeEyes(field, look);
  const { height, width } = look.waves;
  const { across = 0 } = look;

  for (let row = 0; row < rows; row++) {
    const y = area.y + row * cell;
    for (let column = 0; column < columns; column++) {
      const index = row * columns + column;
      const depth = depths[index];
      if (depth < -cell * 2) continue;
      const x = area.x + column * cell;
      const wave = noise.at(x / width, y / (width * 0.6)) * height;
      const ripple = noise.at(x / (width * 0.18) + 40, y / (width * 0.12)) * height * 0.14;
      // Close to the edge the layers follow the surface more faithfully.
      const freedom = clamp(depth / 60) * 0.8 + 0.2;
      const onion = depth + (rounded[index] - depth) * clamp((depth - 5) / 45);
      const cake = y + x * 0.35;
      let place = onion + (cake - onion) * across + (wave + ripple) * freedom;
      for (const eye of eyes) {
        const distance = ((x - eye.x) / eye.wide) ** 2 + ((y - eye.y) / eye.tall) ** 2;
        if (distance < 6) place += eye.rings * Math.exp(-distance) * freedom;
      }
      places[index] = place;
    }
  }
  return places;
}

interface Eye {
  x: number;
  y: number;
  wide: number;
  tall: number;
  rings: number;
}

function placeEyes(field: Field, look: AgateLook): Eye[] {
  if (!look.eyes) return [];
  const { every, radius, rings } = look.eyes;
  const { area, cell, columns, depths } = field;
  const random = new Random(`${look.seed} eyes`);
  const eyes: Eye[] = [];
  for (let x = area.x + random.between(0, every); x < area.x + area.width; ) {
    const size = radius * random.between(0.6, 1.3);
    // Try a few heights and keep the first one that lies well under the surface.
    for (let attempt = 0; attempt < 8; attempt++) {
      const y = area.y + random.between(0.1, 0.95) * area.height;
      const row = Math.floor((y - area.y) / cell);
      const depth = depths[row * columns + Math.floor((x - area.x) / cell)];
      if (depth < size * 0.9 || depth > size * 4) continue;
      const wide = size * random.between(1, 1.5);
      eyes.push({ x, y, wide, tall: size * 0.8, rings: rings * random.between(0.7, 1.2) });
      break;
    }
    x += every * random.between(0.6, 1.4);
  }
  return eyes;
}

function findFacing(field: Field, look: AgateLook): Facing {
  const { columns, rows } = field;
  // Slightly blurred, so light bends around corners instead of snapping.
  const depths = blur(field, 8);
  const length = Math.hypot(look.light.x, look.light.y);
  const lightX = look.light.x / length;
  const lightY = look.light.y / length;
  const lights = new Float32Array(columns * rows);
  const ups = new Float32Array(columns * rows);
  for (let row = 1; row < rows - 1; row++) {
    for (let column = 1; column < columns - 1; column++) {
      const index = row * columns + column;
      // Walking deeper means walking away from the edge.
      const deeperX = depths[index + 1] - depths[index - 1];
      const deeperY = depths[index + columns] - depths[index - columns];
      const size = Math.hypot(deeperX, deeperY) || 1;
      lights[index] = -(deeperX * lightX + deeperY * lightY) / size;
      ups[index] = deeperY / size;
    }
  }
  return { lights, ups };
}

/** Breaks up straight walls, so cliffs look old. Flat ground stays flat. */
function crumble(field: Field, { ups }: Facing, look: AgateLook): Field {
  if (look.crumble === 0) return field;
  const { area, cell, columns, rows } = field;
  const noise = new Noise(`${look.seed} crumble`);
  const depths = field.depths.slice();
  for (let row = 0; row < rows; row++) {
    for (let column = 0; column < columns; column++) {
      const index = row * columns + column;
      if (Math.abs(depths[index]) > 60) continue;
      const wall = 1 - clamp(ups[index] * 1.4);
      if (wall === 0) continue;
      const x = area.x + column * cell;
      const y = area.y + row * cell;
      const bites = 0.5 + 0.5 * noise.layered(x / 34, y / 26, 2);
      depths[index] -= look.crumble * bites * wall;
    }
  }
  return { ...field, depths };
}

/** Averages every spot with its surroundings. This rounds off sharp corners. */
function blur({ cell, columns, rows, depths }: Field, reach: number): Float32Array {
  const steps = Math.round(reach / cell);
  const across = new Float32Array(columns * rows);
  const result = new Float32Array(columns * rows);
  const slide = (from: Float32Array, to: Float32Array, start: number, count: number, stride: number): void => {
    // A sliding window: add the number that enters, take off the one that leaves.
    const at = (i: number): number => from[start + Math.min(count - 1, Math.max(0, i)) * stride];
    let sum = 0;
    for (let i = -steps; i <= steps; i++) sum += at(i);
    for (let i = 0; i < count; i++) {
      to[start + i * stride] = sum / (steps * 2 + 1);
      sum += at(i + steps + 1) - at(i - steps);
    }
  };
  for (let row = 0; row < rows; row++) slide(depths, across, row * columns, columns, 1);
  for (let column = 0; column < columns; column++) slide(across, result, column, rows, columns);
  return result;
}
