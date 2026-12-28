import '../styles/shyBoxes.css';
import { Obstacles, type Obstacle } from './obstacles';

/** A box gives way when something is this close to it. */
const ROOM = 26;

/** Makes boxes see-through while the explorer or something to do is behind them. */
export class ShyBoxes {
  private readonly watched = new Map<Obstacle, Obstacles>();

  /** @param boxes may grow later, for example when an adventure begins */
  constructor(private readonly boxes: readonly Obstacle[]) {}

  /** Fine to call every frame. */
  update(spots: readonly { x: number; y: number }[]): void {
    for (const box of this.boxes) {
      let places = this.watched.get(box);
      if (!places) this.watched.set(box, (places = new Obstacles([box])));
      const isInTheWay = places.boxes.some(({ left, top, width, height }) =>
        spots.some(
          ({ x, y }) => x > left - ROOM && x < left + width + ROOM && y > top - ROOM && y < top + height + ROOM,
        ),
      );
      box.element.classList.toggle('box--shy', isInTheWay);
    }
  }

  destroy(): void {
    for (const places of this.watched.values()) places.destroy();
  }
}
