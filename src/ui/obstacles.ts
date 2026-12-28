import type { Box } from '../logic/freePlace';

/** A box on the screen that name tags should not cover. */
export interface Obstacle {
  element: HTMLElement;
  /** For boxes that keep their size while nobody can see them. */
  isShown?(): boolean;
}

/**
 * Knows where the boxes on the screen are. Measuring is slow, so it only happens
 * when one of them changes its size, and not on every frame.
 */
export class Obstacles {
  private places: readonly { box: Box; obstacle: Obstacle }[] = [];
  private readonly watcher = new ResizeObserver(() => this.measure());

  constructor(private readonly obstacles: readonly Obstacle[]) {
    for (const { element } of obstacles) this.watcher.observe(element);
  }

  /** Every box that can be seen right now. */
  get boxes(): Box[] {
    return this.places.filter(({ obstacle }) => obstacle.isShown?.() ?? true).map(({ box }) => box);
  }

  destroy(): void {
    this.watcher.disconnect();
  }

  private measure(): void {
    this.places = this.obstacles
      .map((obstacle) => ({ box: boxOf(obstacle.element), obstacle }))
      .filter(({ box }) => box.width > 0);
  }
}

/** Counted from the corner of the whole layer, no matter how deep the element is in it. */
function boxOf(element: HTMLElement): Box {
  const { offsetWidth: width, offsetHeight: height } = element;
  const box: Box = { left: 0, top: 0, width, height };
  for (let it: Element | null = element; it instanceof HTMLElement && it.id !== 'ui'; it = it.offsetParent) {
    box.left += it.offsetLeft;
    box.top += it.offsetTop;
  }
  return box;
}
