import '../styles/window.css';
import { agateCorner } from './agate';
import { el, type Child } from './dom';

interface WindowOptions {
  /** Read out loud by screen readers when the window opens. */
  label: string;
  className: string;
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
