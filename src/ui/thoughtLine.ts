import { THOUGHTS } from '../config/tuning';
import type { Services } from '../services';
import '../styles/thoughtLine.css';
import { el } from './dom';

/** A quiet line of text: what the explorer thinks. It fades in and out again. */
export class ThoughtLine {
  private readonly line = el('p', { className: 'thought', attributes: { role: 'status' } });
  private readonly remove: () => void;
  private timer = 0;

  constructor(app: Services) {
    this.remove = app.ui.attach(this.line);
  }

  show(text: string): void {
    window.clearTimeout(this.timer);
    this.line.textContent = text;
    this.line.classList.add('thought--shown');
    const seconds = THOUGHTS.showSeconds + text.length * THOUGHTS.showSecondsPerLetter;
    this.timer = window.setTimeout(() => this.line.classList.remove('thought--shown'), seconds * 1000);
  }

  destroy(): void {
    window.clearTimeout(this.timer);
    this.remove();
  }
}
