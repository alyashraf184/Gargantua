import { el } from './dom';
import { nameForPad } from './padCaps';
import { picture, svg } from './svg';

const ICONS = {
  book: 'M12 6C10 4.5 7 4 3.5 4v14c3.5 0 6.5.5 8.5 2 2-1.5 5-2 8.5-2V4C17 4 14 4.5 12 6ZM12 6v14',
  eye: 'M2.5 12C5 7.5 8.3 5.5 12 5.5s7 2 9.5 6.5c-2.5 4.5-5.8 6.5-9.5 6.5S5 16.5 2.5 12ZM12 9.2a2.8 2.8 0 1 0 0 5.6 2.8 2.8 0 0 0 0-5.6Z',
  pause: 'M8 5v14M16 5v14',
} as const;

/** Only the letter, without the picture of a key around it. */
function smallCap(key: string): HTMLElement {
  const cap = el('span', { className: 'hud__key', text: key });
  nameForPad(cap, key);
  return cap;
}

/**
 * A small mouse button that shows its key. It never takes the keyboard.
 *
 * @param icon shown instead of the text. The mouse and screen readers still find the words.
 */
export function hudButton(text: string, key: string, onClick: () => void, icon?: keyof typeof ICONS): HTMLButtonElement {
  const button = el(
    'button',
    {
      className: icon ? 'hud-box hud__button hud__button--icon' : 'hud-box hud__button',
      // The letter on it goes down with the real key. See feel.ts.
      attributes: { type: 'button', tabindex: '-1', ...(icon && { 'aria-label': text, title: text, 'data-key': key }) },
      onClick,
    },
    ...(icon ? [picture('0 0 24 24', 'hud__icon', svg('path', { d: ICONS[icon] })), smallCap(key)] : [text, el('kbd', { text: key })]),
  );
  // Without this, Space would press the button again instead of jumping.
  button.addEventListener('mousedown', (event) => event.preventDefault());
  return button;
}
