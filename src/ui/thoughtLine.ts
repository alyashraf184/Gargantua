import type { Services } from '../services';
import '../styles/thoughtLine.css';
import { el } from './dom';

/** A quiet line of text: what the explorer thinks. Somebody else decides when it comes and goes. */
export class ThoughtLine {
  private readonly line = el('p', { className: 'thought', attributes: { role: 'status' } });
  private readonly remove: () => void;

  constructor(app: Services) {
    this.remove = app.ui.attach(this.line);
  }

  show(text: string): void {
    this.line.textContent = text;
    this.line.classList.add('thought--shown');
  }

  hide(): void {
    this.line.classList.remove('thought--shown');
  }

  destroy(): void {
    this.remove();
  }
}
