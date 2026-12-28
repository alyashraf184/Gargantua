import { el } from './dom';

/** A small mouse button that shows its key. It never takes the keyboard. */
export function hudButton(text: string, key: string, onClick: () => void): HTMLButtonElement {
  const button = el(
    'button',
    { className: 'hud-box hud__button', attributes: { type: 'button', tabindex: '-1' }, onClick },
    text,
    el('kbd', { text: key }),
  );
  // Without this, Space would press the button again instead of jumping.
  button.addEventListener('mousedown', (event) => event.preventDefault());
  return button;
}
