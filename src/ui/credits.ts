import type { Services } from '../services';
import '../styles/credits.css';
import { button, el } from './dom';
import { lettering } from './lettering';
import type { MenuHandle } from './uiLayer';
import { windowSheet } from './window';

const MAKER = { name: 'blob', page: 'https://github.com/alyashraf184' } as const;

/** Who made all of this. The link opens in your normal browser, also from the Windows program. */
const maker = (): HTMLElement =>
  el(
    'p',
    { className: 'credits__maker' },
    'Made by ',
    el('strong', { text: MAKER.name }),
    el('a', {
      text: MAKER.page.replace('https://', ''),
      attributes: { href: MAKER.page, target: '_blank', rel: 'noopener noreferrer', 'aria-label': `${MAKER.name} on GitHub` },
    }),
  );

/** What stands in the credits, at the end of the game and behind the button on the title. */
export function creditWords(): HTMLElement[] {
  return [
    maker(),
    el('p', { text: 'Built with Phaser, Vite and TypeScript.' }),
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
  // The link stands above it, but Enter should close the window, and not open another one.
  const back = button('Close', close, 'button button--main');
  back.dataset.autofocus = '';
  const sheet = windowSheet(
    { label: 'Credits', className: 'credits-window' },
    lettering('Gargantua', { className: 'credits-window__name', animated: true }),
    ...creditWords(),
    back,
  );
  const handle = app.ui.openMenu(sheet, { onEscape: close });
  app.audio.play('open');
  return handle;
}
