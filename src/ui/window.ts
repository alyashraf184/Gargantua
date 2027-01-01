import { VIEW } from '../config/tuning';
import '../styles/window.css';
import { agateCorner } from './agate';
import { el, type Child } from './dom';

interface WindowOptions {
  /** Read out loud by screen readers when the window opens. */
  label: string;
  className: string;
}

/**
 * The window grows out of something small on the screen, like the book in the
 * hands of the explorer. When it closes, it goes back there.
 */
export function unfoldFrom(sheet: HTMLElement, { x, y }: { x: number; y: number }): void {
  const panel = sheet.querySelector<HTMLElement>('.window');
  panel?.classList.add('window--unfolds');
  panel?.style.setProperty('--hands-x', `${Math.round(x - VIEW.width / 2)}px`);
  panel?.style.setProperty('--hands-y', `${Math.round(y - VIEW.height / 2)}px`);
}

/**
 * A panel in the middle of the screen, with the game dimmed behind it.
 * This only builds it. Show it with `app.ui.openMenu()`.
 */
export function windowSheet(
  { label, className }: WindowOptions,
  ...children: Child[]
): HTMLElement {
  return el(
    'section',
    {
      className: 'screen screen--dim',
      attributes: { role: 'dialog', 'aria-modal': 'true', 'aria-label': label },
    },
    el(
      'div',
      { className: `panel window ${className}` },
      agateCorner(),
      agateCorner('agate-corner--bottom-left'),
      ...children,
    ),
  );
}
