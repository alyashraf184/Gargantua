import { PLANETS } from '../data/planets';
import { desktopApp } from '../desktopApp';
import { countAllFound, countAllTargets } from '../logic/progress';
import type { Services } from '../services';
import '../styles/titleMenu.css';
import { pebbles } from './agate';
import { openConfirm } from './confirmWindow';
import { button, el } from './dom';
import { lettering } from './lettering';
import { openSettings } from './settingsWindow';
import type { MenuHandle } from './uiLayer';

export interface TitleActions {
  onNewGame(): void;
  onContinue(): void;
}

const WELCOME = 'Three real planets. One small ship. A logbook to fill.';
const BROKEN_SAVE =
  'We could not read your old saved game, so we put it aside. Nothing else is wrong, and a new game is just fine.';

/** What New Game would throw away, in one calm sentence. */
function warningFor(found: number, total: number, hasWokenStones: boolean): string {
  if (found === 0 && hasWokenStones) {
    return 'Your logbook is still empty, but the stones you woke will fall asleep again.';
  }
  if (found === 0) {
    return 'This replaces your saved game. Your logbook is still empty, so nothing gets lost.';
  }
  return `This empties your logbook, with ${found} of ${total} discoveries in it. There is no way back.`;
}

export function openTitleMenu(app: Services, actions: TitleActions): MenuHandle {
  const { save } = app;
  const total = countAllTargets(PLANETS);

  const askNewGame = (): void => {
    if (!save.exists) return actions.onNewGame();
    openConfirm(app, {
      title: 'Start all over?',
      text: warningFor(countAllFound(PLANETS, save.scans), total, save.stones.size > 0),
      yes: 'Start a new game',
      no: 'Keep my logbook',
      onYes: actions.onNewGame,
    });
  };

  const menu = el('nav', { className: 'menu title__menu', attributes: { 'aria-label': 'Main menu' } });
  const note = el('p', { className: 'title__note' });
  const desktop = desktopApp();
  const always = [button('Settings', () => openSettings(app, { onSaveErased: fill }))];
  if (desktop) always.push(button('Quit', () => desktop.quit()));

  /** Also runs again after the save was erased, because Continue has to go. */
  function fill(): void {
    if (save.exists) {
      const found = countAllFound(PLANETS, save.scans);
      menu.replaceChildren(
        button('Continue', actions.onContinue, 'button button--main'),
        button('New Game', askNewGame),
        ...always,
      );
      note.replaceChildren(pebbles(found, total), `${found} of ${total} discoveries so far`);
    } else {
      menu.replaceChildren(button('New Game', askNewGame, 'button button--main'), ...always);
      note.replaceChildren(save.loadStatus === 'broken' ? BROKEN_SAVE : WELCOME);
    }
  }
  fill();

  return app.ui.openMenu(
    el(
      'section',
      { className: 'screen title', attributes: { 'aria-label': 'Title screen' } },
      el('h1', { className: 'title__name' }, lettering('Gargantua', { banded: true, animated: true })),
      note,
      menu,
      el(
        'p',
        { className: 'title__keys' },
        el('kbd', { text: '↑' }),
        el('kbd', { text: '↓' }),
        ' to choose, ',
        el('kbd', { text: 'Enter' }),
        ' to go. A mouse works too.',
        ...(desktop ? [' ', el('kbd', { text: 'F11' }), ' turns fullscreen on or off.'] : []),
      ),
    ),
  );
}
