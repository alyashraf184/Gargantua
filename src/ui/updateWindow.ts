import type { DesktopApp, UpdateNews } from '../desktopApp';
import type { Services } from '../services';
import '../styles/updateWindow.css';
import { button, el } from './dom';
import type { MenuHandle } from './uiLayer';
import { windowSheet } from './window';

/** What the window says. Each of these is one short moment. */
const WORDS = {
  looking: { title: 'Looking for a new version', text: 'One moment. We ask GitHub, where the game is published.' },
  newest: { title: 'All up to date', text: 'You are playing the newest version.' },
  getting: { title: 'Getting the new version', text: 'The game starts again by itself when it is ready. Your progress is safe.' },
  page: { title: 'The new version is in your browser', text: 'This copy of the game cannot replace itself, so we opened the download page for you.' },
  failed: { title: 'That did not work', text: 'Maybe there is no internet right now. Nothing has changed, and you can just play on.' },
} as const;

/**
 * Looks for a new version and gets it. It only exists in the Windows program. A web page is
 * always the newest version.
 */
export function openUpdate(app: Services, desktop: DesktopApp): MenuHandle {
  const title = el('h2', { className: 'heading' });
  const text = el('p', { className: 'story', attributes: { role: 'status' } });
  const bar = el('div', { className: 'update__fill' });
  const way = el('div', { className: 'update__bar', attributes: { role: 'progressbar', 'aria-label': 'Download', 'aria-valuemin': '0', 'aria-valuemax': '100' } }, bar);
  const buttons = el('div', { className: 'confirm__buttons' });
  let isGetting = false;

  const close = (): void => {
    // Halfway through, there is nothing to go back to. It only takes a moment.
    if (isGetting) return;
    handle.close();
    app.audio.play('close');
  };
  const show = (words: { title: string; text: string }, ...choices: HTMLElement[]): void => {
    title.textContent = words.title;
    text.textContent = words.text;
    way.hidden = true;
    buttons.replaceChildren(...choices);
    choices[0]?.focus();
  };
  const back = (label: string): HTMLButtonElement => button(label, close, 'button button--main');

  const get = async (canInstall: boolean): Promise<void> => {
    app.audio.play('click');
    isGetting = canInstall;
    if (canInstall) {
      show(WORDS.getting);
      way.hidden = false;
      progress(0);
    }
    try {
      await desktop.getUpdate(progress);
      // The program closes now. Without that, it has opened the page.
      if (!canInstall) show(WORDS.page, back('Back'));
    } catch {
      isGetting = false;
      if (handle.isOpen) show(WORDS.failed, back('Back'));
    }
  };
  const progress = (share: number): void => {
    bar.style.scale = `${share} 1`;
    way.setAttribute('aria-valuenow', String(Math.round(share * 100)));
  };

  const tell = (news: UpdateNews): void => {
    if (!handle.isOpen) return;
    if (news.is === 'newest') return show(WORDS.newest, back('Back'));
    app.audio.play('name-appears');
    const { version, canInstall } = news;
    show(
      { title: `Version ${version} is here`, text: 'It takes about a minute. Your progress is safe.' },
      button(canInstall ? 'Update now' : 'Open the download page', () => void get(canInstall), 'button button--main'),
      button('Later', close),
    );
  };

  const sheet = windowSheet({ label: 'Update', className: 'confirm update' }, title, text, way, buttons);
  const handle = app.ui.openMenu(sheet, { onEscape: close });
  show(WORDS.looking, back('Cancel'));
  app.audio.play('open');
  desktop.lookForUpdate().then(tell, () => {
    if (handle.isOpen) show(WORDS.failed, back('Back'));
  });
  return handle;
}
