import { PLANETS } from '../data/planets';
import { TITLE } from '../data/story';
import { desktopApp } from '../desktopApp';
import { warningBeforeErasing } from '../logic/losses';
import { progressText } from '../logic/trip';
import type { Services } from '../services';
import '../styles/titleMenu.css';
import { openConfirm } from './confirmWindow';
import { openCredits } from './credits';
import { button, el, placeIn } from './dom';
import { openSettings } from './settingsWindow';
import type { MenuHandle } from './uiLayer';
import { openUpdate } from './updateWindow';

export interface TitleActions {
  onNewGame(): void;
  onContinue(): void;
  /** Where the mouse is. 0, 0 is the middle, and the edges are at 1 and -1. */
  onLook(x: number, y: number): void;
  onSaveErased(): void;
  /** Calm mode counts something else, so the lights may have changed. */
  onCalmMode(): void;
}

/** After this long without a touch, the words step aside and leave you alone with the night. */
const IDLE_MS = 30_000;

const BROKEN_SAVE =
  'We could not read your old saved game, so we put it aside. Nothing else is wrong, and a new game is just fine.';
const NOT_SAVING =
  'Your browser will not let the game save. You can play, but keep this tab open until you are done.';

/** A few quiet words below the name. Everything else is the picture. */
export function openTitleMenu(app: Services, actions: TitleActions): MenuHandle {
  const { audio, save } = app;
  const word = (text: string, onClick: () => void): HTMLButtonElement => button(text, onClick, 'title__word');

  const askNewGame = (): void => {
    // Perhaps a game was started in another tab since this menu opened.
    save.catchUp();
    if (!save.exists) {
      audio.play('click');
      actions.onNewGame();
      return;
    }
    openConfirm(app, {
      title: 'Start all over?',
      text: warningBeforeErasing(PLANETS, save),
      yes: 'Start a new game',
      no: 'Keep my game',
      onYes: actions.onNewGame,
    });
  };

  const goOn = (): void => {
    audio.play('click');
    save.catchUp();
    actions.onContinue();
  };

  const words = el('nav', { className: 'menu title__words', attributes: { 'aria-label': 'Main menu' } });
  const note = el('p', { className: 'title__note' });
  const progress = el('p', { className: 'hidden-text' });
  const desktop = desktopApp();
  const onSaveErased = (): void => {
    fill();
    actions.onSaveErased();
  };
  const onClose = (): void => {
    showProgress();
    actions.onCalmMode();
  };
  const always = [word('Settings', () => openSettings(app, { onSaveErased, onClose })), word('Credits', () => openCredits(app))];
  if (desktop) always.push(word('Update', () => openUpdate(app, desktop)), word('Quit', () => desktop.quit()));

  /** The picture shows it with lamps and light. Only a screen reader needs the numbers. */
  function showProgress(): void {
    progress.replaceChildren(save.exists ? progressText(PLANETS, save, app.settings.values.calmMode) : '');
  }

  /** Also runs again after the save was erased, because Continue has to go. */
  function fill(): void {
    const first = save.exists ? [word('Continue', goOn), word('New Game', askNewGame)] : [word('New Game', askNewGame)];
    words.replaceChildren(...first, ...always);
    note.replaceChildren(save.loadStatus === 'broken' ? BROKEN_SAVE : save.isStoring ? '' : NOT_SAVING);
    showProgress();
  }
  fill();

  const screen = el(
    'section',
    { className: 'screen title', attributes: { 'aria-label': 'Title screen' } },
    // The big letters are part of the picture.
    el('h1', { className: 'hidden-text', text: TITLE }),
    words,
    note,
    progress,
  );
  screen.addEventListener('pointermove', (event) => {
    const { x, y } = placeIn(screen, event);
    actions.onLook(x / 640 - 1, y / 360 - 1);
  });

  let idle = 0;
  const wake = (event?: Event): void => {
    // Whoever comes back presses any key to see whether the game is still there. That should not start it.
    if (event?.type === 'keydown' && screen.classList.contains('title--idle')) event.preventDefault();
    window.clearTimeout(idle);
    screen.classList.remove('title--idle');
    idle = window.setTimeout(() => screen.classList.add('title--idle'), IDLE_MS);
  };
  const signs = ['pointermove', 'pointerdown', 'keydown'] as const;
  for (const sign of signs) window.addEventListener(sign, wake);
  wake();
  return app.ui.openMenu(screen, {
    onKey: (code) => {
      // The words stand in a row. Up and down go along it, too, because every other menu is a list.
      if (code !== 'ArrowUp' && code !== 'ArrowDown') return false;
      app.ui.focusNext(code === 'ArrowDown' ? 1 : -1);
      return true;
    },
    onGone: () => {
      window.clearTimeout(idle);
      for (const sign of signs) window.removeEventListener(sign, wake);
    },
  });
}
