import type { Services } from '../services';
import '../styles/confirmWindow.css';
import { button, el } from './dom';
import type { MenuHandle } from './uiLayer';
import { windowSheet } from './window';

export interface ConfirmOptions {
  title: string;
  text: string;
  /** The words on the button that goes ahead. */
  yes: string;
  /** The words on the safe button. */
  no: string;
  onYes(): void;
  onNo?(): void;
}

/** Asks before something that cannot be undone. The safe answer has the focus. */
export function openConfirm(app: Services, options: ConfirmOptions): MenuHandle {
  const answer = (then?: () => void): void => {
    handle.close();
    app.audio.play('close');
    then?.();
  };
  const sayNo = (): void => answer(options.onNo);

  const safeButton = button(options.no, sayNo, 'button button--main');
  safeButton.dataset.autofocus = '';

  const sheet = windowSheet(
    { label: options.title, className: 'confirm' },
    el('h2', { className: 'heading', text: options.title }),
    el('p', { className: 'story', text: options.text, attributes: { id: 'confirm-text' } }),
    el(
      'div',
      { className: 'confirm__buttons' },
      safeButton,
      button(options.yes, () => answer(options.onYes)),
    ),
  );
  sheet.setAttribute('aria-describedby', 'confirm-text');

  const handle = app.ui.openMenu(sheet, { onEscape: sayNo });
  app.audio.play('open');
  return handle;
}
