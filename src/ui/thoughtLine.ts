import { THOUGHTS } from '../config/tuning';
import type { Services } from '../services';
import '../styles/thoughtLine.css';
import { el } from './dom';
import { ReadingTimer } from './readingTimer';

/** A quiet line of text: what the explorer thinks. It fades in and out again. */
export class ThoughtLine {
  private readonly line = el('p', { className: 'thought', attributes: { role: 'status' } });
  private readonly remove: () => void;
  private readonly timer: ReadingTimer;

  constructor(app: Services) {
    this.remove = app.ui.attach(this.line);
    this.timer = new ReadingTimer(app.ui);
  }

  show(text: string): void {
    this.line.textContent = text;
    this.line.classList.add('thought--shown');
    const seconds = THOUGHTS.showSeconds + text.length * THOUGHTS.showSecondsPerLetter;
    this.timer.start(seconds, () => this.line.classList.remove('thought--shown'));
  }

  destroy(): void {
    this.timer.stop();
    this.remove();
  }
}
