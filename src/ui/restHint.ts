import type { Services } from '../services';
import '../styles/restHint.css';
import { el } from './dom';

let remove: (() => void) | undefined;

/** One very quiet line at the bottom, for somebody who sits there and enjoys the view. */
export function showRestHint({ ui }: Services): void {
  hideRestHint();
  remove = ui.attach(el('p', { className: 'rest-hint' }, el('kbd', { text: 'P' }), 'Take a picture'));
}

export function hideRestHint(): void {
  remove?.();
  remove = undefined;
}
