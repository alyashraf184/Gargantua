import { desktopApp } from '../desktopApp';
import '../styles/plainPage.css';
import { button, el } from './dom';

/** After an error, the game gets this long to show that it is still alive. */
const WAIT_MS = 900;

/**
 * Without this, a serious mistake in our code would only freeze the picture, and nobody
 * would know why. Small mistakes do not matter: the game goes on, so nothing is shown.
 *
 * @param framesSoFar how many pictures the game has drawn. If that number stops, it is stuck.
 */
export function watchForCrashes(stage: HTMLElement, framesSoFar: () => number): void {
  let isShown = false;
  const check = (reason: unknown): void => {
    const before = framesSoFar();
    window.setTimeout(() => {
      // A tab in the background does not draw anything, and that is fine.
      const isStuck = framesSoFar() === before && document.visibilityState === 'visible';
      if (!isStuck || isShown) return;
      isShown = true;
      showCrash(stage, reason);
    }, WAIT_MS);
  };
  window.addEventListener('error', ({ error, message }) => check(error ?? message));
  window.addEventListener('unhandledrejection', ({ reason }) => check(reason));
}

function showCrash(stage: HTMLElement, reason: unknown): void {
  const restart = button('Start again', () => window.location.reload(), 'button button--main');
  const desktop = desktopApp();
  const page = el(
    'section',
    { className: 'plain-page plain-page--crash', attributes: { role: 'alertdialog', 'aria-label': 'The game has stopped' } },
    el('h1', { className: 'heading', text: 'The ship has the hiccups' }),
    el('p', { text: 'Something went wrong, and the game has stopped. We are sorry! Everything you found is saved.' }),
    el('div', { className: 'plain-page__buttons' }, restart, desktop && button('Quit', () => desktop.quit())),
    el(
      'details',
      { className: 'plain-page__details' },
      el('summary', { text: 'What happened? (for curious people)' }),
      // Only ever as plain text, so nothing in it can turn into code.
      el('pre', { text: reason instanceof Error ? (reason.stack ?? reason.message) : String(reason) }),
    ),
  );
  stage.append(page);
  restart.focus();
}
