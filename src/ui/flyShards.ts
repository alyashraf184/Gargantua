import { el } from './dom';
import { shardIcon } from './shardIcon';

const SECONDS = 0.62;
/** The next one starts so much later. */
const EVERY = 0.055;

/**
 * Lets a handful of shards fly from one thing on the screen to another.
 *
 * @param onLand called for every one of them, with how far the whole flight is
 * @returns done when the last one has landed
 */
export function flyShards(from: HTMLElement, to: HTMLElement, count: number, onLand: (share: number) => void): Promise<void> {
  const home = from.closest<HTMLElement>('.window') ?? from;
  const box = home.getBoundingClientRect();
  // The whole page may be drawn bigger or smaller than it thinks.
  const scale = box.width / home.offsetWidth || 1;
  const middleOf = (element: HTMLElement): { x: number; y: number } => {
    const { left, top, width, height } = element.getBoundingClientRect();
    return { x: (left + width / 2 - box.left) / scale, y: (top + height / 2 - box.top) / scale };
  };
  const [start, end] = [middleOf(from), middleOf(to)];
  const flights = Array.from({ length: count }, async (_, i) => {
    const shard = el('span', { className: 'flying-shard', attributes: { 'aria-hidden': 'true' } }, shardIcon());
    home.append(shard);
    const swing = { x: (Math.random() - 0.5) * 120, y: -60 - Math.random() * 70 };
    const at = (share: number): string => {
      const bend = 4 * share * (1 - share);
      const x = start.x + (end.x - start.x) * share + swing.x * bend;
      const y = start.y + (end.y - start.y) * share + swing.y * bend;
      return `translate(${x}px, ${y}px) rotate(${share * 200}deg) scale(${1.25 - 0.55 * share})`;
    };
    const steps = Array.from({ length: 9 }, (_, k) => ({ transform: at(k / 8), opacity: k === 0 ? 0 : 1 }));
    await shard.animate(steps, { duration: SECONDS * 1000, delay: i * EVERY * 1000, easing: 'cubic-bezier(0.5, 0, 0.7, 1)', fill: 'backwards' })
      .finished;
    shard.remove();
    onLand((i + 1) / count);
  });
  return Promise.all(flights).then(() => undefined);
}
