import Phaser from 'phaser';
import type { Area } from './field';

/** Graphics cards dislike very wide pictures, so long ones are cut into tiles. */
const TILE_WIDTH = 1024;
/** Tiles start on a multiple of this, which keeps them lined up with a Field. */
const TILE_GRID = 4;

let nextNumber = 0;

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
    this.scene.events.once(Phaser.Scenes.Events.SHUTDOWN, () => texture.destroy());
    return texture;
  }

  /** Paints one picture and returns its name, for use with add.image(). */
  paint(width: number, height: number, draw: (context: CanvasRenderingContext2D) => void): string {
    const texture = this.canvas(width, height);
    draw(texture.context);
    texture.refresh();
    return texture.key;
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
