import type { Tag } from '../data/types';
import { freeTop, type Box } from '../logic/freePlace';
import type { Services } from '../services';
import '../styles/worldLabels.css';
import { el } from './dom';
import { Obstacles, type Obstacle } from './obstacles';
import { tagBadge } from './tag';

export interface WorldLabel {
  /** Stays the same from frame to frame, so the element can be reused. */
  id: string;
  text: string;
  tag: Tag;
  /** The spot on the screen the label points at. */
  x: number;
  y: number;
}

const GAP = 6;
/** How far the label floats above the spot it points at. */
const LIFT = 14;

interface Item {
  element: HTMLElement;
  key: string;
  width: number;
  height: number;
  /** How far the label was pushed up or down to make room. Unknown until placed. */
  push: number | undefined;
}

const clamp = (value: number, low: number, high: number): number =>
  Math.min(Math.max(value, low), high);

/** The honest name tags that float next to things in Reality View. */
export class WorldLabels {
  private readonly layer = el('div', { className: 'world-labels' });
  private readonly items = new Map<string, Item>();
  private readonly obstacles: Obstacles;
  private readonly cleanUps: (() => void)[];
  /** The part of the screen for labels. Its size is set in worldLabels.css. */
  private area: Box = { left: 0, top: 0, width: 0, height: 0 };

  /** @param boxes everything on the screen that a label should not cover */
  constructor(
    private readonly app: Services,
    boxes: readonly Obstacle[],
  ) {
    this.obstacles = new Obstacles(boxes);
    this.cleanUps = [
      () => this.obstacles.destroy(),
      app.ui.attach(this.layer),
      // Another text size means other sizes for everything, so measure again.
      app.settings.watch(() => this.clear()),
    ];
  }

  /** Call every frame with everything that should have a label right now. */
  update(labels: readonly WorldLabel[]): void {
    const wanted = new Set(labels.map(({ id }) => id));
    for (const [id, item] of this.items) {
      if (wanted.has(id)) continue;
      item.element.remove();
      this.items.delete(id);
    }

    const { area } = this;
    const placed = this.obstacles.boxes.map((box) => ({
      ...box,
      left: box.left - area.left,
      top: box.top - area.top,
    }));
    for (const label of labels) {
      const item = this.itemFor(label);
      const { width, height } = item;
      const lowest = area.height - height;
      const left = clamp(label.x - area.left - width / 2, 0, area.width - width);
      const home = clamp(label.y - area.top - height - LIFT, 0, lowest);

      const free = freeTop({ left, top: home, width, height }, placed, GAP, lowest);
      item.element.classList.toggle('world-label--no-room', free === undefined);
      if (free === undefined) continue;
      placed.push({ left, top: free, width, height });

      // Making room for a neighbor is a soft movement, never a jump.
      const target = free - home;
      const before = item.push ?? target;
      const speed = this.app.settings.values.reducedMotion ? 1 : 0.2;
      item.push = before + (target - before) * speed;
      const top = home + item.push;
      item.element.style.transform = `translate(${left.toFixed(1)}px, ${top.toFixed(1)}px)`;
    }
  }

  destroy(): void {
    for (const cleanUp of this.cleanUps) cleanUp();
  }

  private clear(): void {
    this.items.clear();
    this.layer.replaceChildren();
    const { offsetLeft: left, offsetTop: top, offsetWidth: width, offsetHeight: height } = this.layer;
    this.area = { left, top, width, height };
  }

  private itemFor({ id, text, tag }: WorldLabel): Item {
    const key = `${tag} ${text}`;
    const known = this.items.get(id);
    if (known?.key === key) return known;
    known?.element.remove();

    const element = el('p', { className: 'world-label' }, tagBadge(tag), text);
    this.layer.append(element);
    // Measuring is slow, so it happens once and not on every frame.
    const { offsetWidth: width, offsetHeight: height } = element;
    const item: Item = { element, key, width, height, push: undefined };
    this.items.set(id, item);
    return item;
  }
}
