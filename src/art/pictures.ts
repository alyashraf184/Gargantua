import Phaser from 'phaser';
import { sharpnessOf } from '../view';
import type { Area } from './field';

type Draw = (context: CanvasRenderingContext2D) => void;

/** Graphics cards dislike very wide pictures, so long ones are cut into tiles. */
const TILE_WIDTH = 1024;
/** Tiles start on a multiple of this, which keeps them lined up with a Field. */
const TILE_GRID = 4;

let nextNumber = 0;

const isPowerOfTwo = (size: number): boolean => size > 0 && (size & (size - 1)) === 0;

/**
 * Some sizes, like 512 x 128, make Phaser think of wallpaper: the picture starts again
 * at its own edge, and a thin line of the left side shows up on the right.
 */
function keepEdgesApart(texture: Phaser.Textures.Texture): void {
  // Every other size already keeps its edges apart. Saying it again would send the whole
  // picture to the graphics card a second time, which makes every arrival slower.
  const { width, height } = texture.source[0] ?? { width: 0, height: 0 };
  if (!isPowerOfTwo(width) || !isPowerOfTwo(height)) return;
  const { CLAMP_TO_EDGE } = Phaser.Textures.WrapMode;
  texture.setWrap(CLAMP_TO_EDGE, CLAMP_TO_EDGE);
}

/**
 * Paints pictures with code and turns them into something Phaser can show.
 * When the scene ends, all of them are thrown away again to free the memory.
 */
export class Pictures {
  constructor(private readonly scene: Phaser.Scene) {}

  /** An empty picture, for things that are drawn again every frame. */
  canvas(width: number, height: number): Phaser.Textures.CanvasTexture {
    const name = `picture-${nextNumber++}`;
    const texture = this.scene.textures.createCanvas(name, Math.ceil(width), Math.ceil(height));
    if (!texture) throw new Error('The browser could not make a picture.');
    keepEdgesApart(texture);
    this.scene.events.once(Phaser.Scenes.Events.SHUTDOWN, () => texture.destroy());
    return texture;
  }

  /**
   * Paints one picture and returns its name, for use with add.image().
   *
   * On a large screen it gets more dots. The painter does not notice that: it still
   * draws in our usual pixels, and the picture still says it has the usual size.
   */
  paint(width: number, height: number, draw: Draw): string {
    return this.make(width, height, sharpnessOf(this.scene), draw);
  }

  /** The same with exactly one dot per pixel, for soft things and for painting dot by dot. */
  paintSoft(width: number, height: number, draw: Draw): string {
    return this.make(width, height, 1, draw);
  }

  private make(width: number, height: number, sharpness: number, draw: Draw): string {
    const canvas = document.createElement('canvas');
    canvas.width = Math.ceil(width * sharpness);
    canvas.height = Math.ceil(height * sharpness);
    const context = canvas.getContext('2d', { willReadFrequently: true });
    const name = `picture-${nextNumber++}`;
    // The size we tell Phaser is in our pixels, whatever the number of dots is.
    const size = [canvas.width / sharpness, canvas.height / sharpness] as const;
    if (!context) throw new Error('The browser could not make a picture.');
    context.scale(sharpness, sharpness);
    draw(context);
    const texture = this.scene.textures.create(name, canvas, ...size);
    if (!texture) throw new Error('The browser could not make a picture.');
    texture.add('__BASE', 0, 0, 0, ...size);
    keepEdgesApart(texture);
    this.scene.events.once(Phaser.Scenes.Events.SHUTDOWN, () => texture.destroy());
    return name;
  }

  /**
   * Paints something as large as a whole landscape.
   *
   * @param topOf how high the picture reaches between two x positions, so that
   * no memory is wasted on empty sky.
   * @param draw paints one tile. The tile's own corner is at 0, 0.
   */
  tiles(
    area: Area,
    topOf: (fromX: number, toX: number) => number,
    draw: (context: CanvasRenderingContext2D, tile: Area) => void,
  ): Phaser.GameObjects.Image[] {
    const images: Phaser.GameObjects.Image[] = [];
    for (let left = 0; left < area.width; left += TILE_WIDTH) {
      const width = Math.min(TILE_WIDTH, area.width - left);
      const x = area.x + left;
      const gap = Math.max(0, topOf(x, x + width) - area.y);
      const top = Math.floor(gap / TILE_GRID) * TILE_GRID;
      const tile = { x, y: area.y + top, width, height: area.height - top };
      const name = this.paint(tile.width, tile.height, (context) => draw(context, tile));
      images.push(this.scene.add.image(tile.x, tile.y, name).setOrigin(0));
    }
    return images;
  }
}
