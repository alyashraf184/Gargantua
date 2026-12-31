import type { Services } from '../services';
import '../styles/radioBox.css';
import { el } from './dom';
import type { Obstacle } from './obstacles';
import { ReadingTimer } from './readingTimer';
import { picture, svg } from './svg';

/** A message stays longer if there is more to read. In seconds. */
const READING = { base: 2.5, perLetter: 0.055 };

export const readingSeconds = (text: string): number => READING.base + text.length * READING.perLetter;

/** The ship as a small portrait: round, white and curious. */
export function shipPortrait(): SVGSVGElement {
  return picture(
    '0 0 48 48',
    'radio__ship',
    svg('path', { d: 'M15 37 9 44M33 37l6 7M24 12V5', class: 'radio__line' }),
    svg('circle', { cx: 24, cy: 5, r: 2.6, fill: '#8ff5e2' }),
    svg('circle', { cx: 24, cy: 26, r: 15, fill: '#f1e8dc', class: 'radio__line' }),
    svg('circle', { cx: 24, cy: 26, r: 8, fill: '#d98a3d', class: 'radio__line' }),
    svg('circle', { cx: 24, cy: 26, r: 4.6, fill: '#241532' }),
    svg('circle', { cx: 22.4, cy: 24.2, r: 1.5, fill: '#fff4dc' }),
  );
}

/** What the ship says over the radio. It sits in a corner, away from the action. */
export class RadioBox implements Obstacle {
  private readonly words = el('p', { attributes: { role: 'status' } });
  readonly element: HTMLElement;
  private readonly remove: () => void;
  private readonly timer: ReadingTimer;

  /** @param shape wide and flat, for a place in the middle of the lower edge */
  constructor(app: Services, shape: 'corner' | 'wide' = 'corner') {
    const className = shape === 'wide' ? 'hud-box radio radio--wide' : 'hud-box radio';
    this.element = el('div', { className }, shipPortrait(), this.words);
    this.remove = app.ui.attach(this.element);
    this.timer = new ReadingTimer(app.ui);
  }

  isShown(): boolean {
    return this.element.classList.contains('radio--on');
  }

  /** Shows a message that goes away by itself. */
  say(text: string): void {
    this.show(text);
    this.timer.start(readingSeconds(text), () => this.hide());
  }

  /** Shows a message until somebody calls hide(). */
  show(text: string): void {
    this.timer.stop();
    this.words.textContent = text;
    this.element.classList.add('radio--on');
  }

  hide(): void {
    this.element.classList.remove('radio--on');
  }

  destroy(): void {
    this.timer.stop();
    this.remove();
  }
}
