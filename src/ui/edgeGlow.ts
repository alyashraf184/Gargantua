import '../styles/edgeGlow.css';
import { el } from './dom';

export type Glow = 'heat' | 'cold' | 'air' | 'hearts';

/** Colors the edges of the picture when the explorer is in trouble. */
export class EdgeGlow {
  private readonly glow = el('div', { className: 'edge-glow' });
  private readonly flash = el('div', { className: 'edge-glow edge-glow--hit' });
  readonly elements = [this.glow, this.flash];
  private shown = '';

  /** Fine to call every frame. @param strength from 0 to 1 */
  set(kind: Glow | undefined, strength: number): void {
    const level = kind ? Math.round(strength * 20) / 20 : 0;
    const next = `${kind} ${level}`;
    if (next === this.shown) return;
    this.shown = next;
    if (kind) this.glow.dataset['kind'] = kind;
    this.glow.style.opacity = String(level);
  }

  /** Something just hurt. */
  hit(): void {
    this.flash.classList.remove('edge-glow--now');
    void this.flash.offsetWidth;
    this.flash.classList.add('edge-glow--now');
  }
}
