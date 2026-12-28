import type { Services } from '../services';
import '../styles/toast.css';
import { el } from './dom';
import { ReadingTimer } from './readingTimer';

let hideCurrent: (() => void) | undefined;

/** Takes the message away early, because it belongs to a place you just left. */
export function hideToast(): void {
  hideCurrent?.();
}

/**
 * A small message that goes away by itself, for things like "Your browser will
 * not let us save". A new message replaces the old one. A window that opens
 * later lies on top of it.
 */
export function showToast(app: Services, text: string, seconds = 6): void {
  hideCurrent?.();
  const message = el('p', { className: 'panel toast', attributes: { role: 'status' } });
  const remove = app.ui.attach(message);

  // Screen readers only read text that appears in a box they already know, so
  // the words arrive a moment after the empty box.
  const showTimer = window.setTimeout(() => {
    message.textContent = text;
  }, 60);
  const hideTimer = new ReadingTimer(app.ui);
  hideTimer.start(seconds, () => hideCurrent?.());

  hideCurrent = () => {
    window.clearTimeout(showTimer);
    hideTimer.stop();
    remove();
    hideCurrent = undefined;
  };
}
