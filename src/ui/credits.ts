import type { Services } from '../services';
import '../styles/credits.css';
import { button, el } from './dom';
import { lettering } from './lettering';
import type { MenuHandle } from './uiLayer';
import { windowSheet } from './window';

/** What stands in the credits, at the end of the game and behind the button on the title. */
export function creditWords(): HTMLElement[] {
  return [
    el('p', { text: 'Made with Phaser, Vite and TypeScript.' }),
    el('p', { text: 'Every picture, every sound and every note of the music is made by code.' }),
    el('p', {
      text: 'The real numbers come from the NASA Exoplanet Archive and from the papers listed in your logbook.',
    }),
    el('p', { className: 'credits__thanks', text: 'Thank you for looking so closely.' }),
  ];
}

export function openCredits(app: Services): MenuHandle {
  const close = (): void => {
    handle.close();
    app.audio.play('close');
  };
  const sheet = windowSheet(
    { label: 'Credits', className: 'credits-window' },
    lettering('Gargantua', { className: 'credits-window__name', animated: true }),
    ...creditWords(),
    button('Close', close, 'button button--main'),
  );
  const handle = app.ui.openMenu(sheet, { onEscape: close });
  app.audio.play('open');
  return handle;
}
