import '../styles/goalArrow.css';
import { el } from './dom';
import { picture, svg } from './svg';

export type Side = 'left' | 'right' | 'up' | 'down';

/** Where the goal is, seen from the explorer. */
export interface Pointer {
  /** At which edge of the picture. Undefined if there is nothing to point at outside of it. */
  side: Side | undefined;
  /** Where it is on the screen. For the edges above and below, only x matters. */
  spot?: { x: number; y: number };
  word: string;
  /** How far away it is, in steps of a few meters. */
  meters?: number;
  isUrgent: boolean;
}

/** An arrow above or below never leaves the middle part of the screen. */
const ARROW_FROM = 330;
const ARROW_TO = 950;

/** Points to the goal: an arrow at the edge if it is far away, and a small sign above it if you can see it. */
export class GoalArrow {
  readonly element: HTMLElement;
  readonly mark: HTMLElement;
  private readonly word = el('span', { className: 'edge-arrow__word' });
  private readonly far = el('span', { className: 'edge-arrow__far' });
  private shown = '';

  constructor() {
    const arrow = (): SVGSVGElement => picture('0 0 24 24', 'edge-arrow__icon', svg('path', { d: 'M8 4l9 8-9 8' }));
    this.element = el('div', { className: 'hud-box edge-arrow' }, el('span', { className: 'edge-arrow__words' }, this.word, this.far), arrow());
    this.mark = el(
      'div',
      { className: 'goal-mark', attributes: { 'aria-hidden': 'true' } },
      picture('0 0 24 16', 'goal-mark__icon', svg('path', { d: 'M3 3l9 9 9-9' })),
    );
    this.element.hidden = true;
    this.mark.hidden = true;
  }

  /** Fine to call every frame. */
  set({ side, word, isUrgent, spot, meters }: Pointer): void {
    this.mark.hidden = side !== undefined || spot === undefined;
    if (!side && spot) this.mark.style.transform = `translate(${spot.x.toFixed(1)}px, ${spot.y.toFixed(1)}px)`;
    const isAcross = side === 'left' || side === 'right';
    const x = spot?.x ?? 0;
    const left = isAcross ? '' : `${Math.round(Math.min(ARROW_TO, Math.max(ARROW_FROM, x)) / 4) * 4}px`;
    const next = `${side} ${word} ${isUrgent} ${left} ${meters}`;
    if (next === this.shown) return;
    this.shown = next;
    this.element.hidden = side === undefined;
    this.element.style.left = left;
    for (const it of ['left', 'up', 'down'] as const) {
      this.element.classList.toggle(`edge-arrow--${it}`, side === it);
    }
    this.element.classList.toggle('edge-arrow--urgent', isUrgent);
    this.word.textContent = word;
    this.far.textContent = meters === undefined ? '' : `${meters} m`;
  }
}
