import { version } from '../../package.json';
import { PLANETS } from '../data/planets';
import { desktopApp } from '../desktopApp';
import { warningBeforeErasing } from '../logic/losses';
import { lightsOn } from '../logic/goal';
import { progressText } from '../logic/trip';
import type { Services } from '../services';
import '../styles/titleMenu.css';
import { openConfirm } from './confirmWindow';
import { openCredits } from './credits';
import { button, el, placeIn } from './dom';
import { lettering } from './lettering';
import { LimaLights } from './limaLights';
import { openSettings } from './settingsWindow';
import type { MenuHandle } from './uiLayer';

export interface TitleActions {
  onNewGame(): void;
  onContinue(): void;
  /** The mouse is here now, in pixels of our own. */
  onLook(x: number, y: number): void;
  /** Somebody clicked on the picture, and not on a button. */
  onTouch(x: number, y: number): void;
  onSaveErased(): void;
}

/** After this long without a touch, the menu steps aside and leaves you alone with the sunrise. */
const IDLE_MS = 45_000;

const WELCOME = 'Nine real planets. One small ship. And a light that has just blinked.';
const BROKEN_SAVE =
  'We could not read your old saved game, so we put it aside. Nothing else is wrong, and a new game is just fine.';
const NOT_SAVING =
  'Your browser will not let the game save. You can play, but keep this tab open until you are done.';

export function openTitleMenu(app: Services, actions: TitleActions): MenuHandle {
  const { audio, save } = app;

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

  const menu = el('nav', { className: 'menu title__menu', attributes: { 'aria-label': 'Main menu' } });
  const note = el('p', { className: 'title__note' });
  /** The lights that are on again stand in the sky above the sunrise. */
  const sky = el('div', { className: 'title__lights', attributes: { 'aria-hidden': 'true' } });
  const desktop = desktopApp();
  const onSaveErased = (): void => {
    fill();
    actions.onSaveErased();
  };
  const always = [button('Settings', () => openSettings(app, { onSaveErased, onClose: showProgress }))];
  if (desktop) always.push(button('Quit', () => desktop.quit()));

  /** Calm mode counts something else, so this line is written again after the settings. */
  function showProgress(): void {
    if (!save.exists) return;
    const { calmMode } = app.settings.values;
    note.replaceChildren(progressText(PLANETS, save, calmMode));
    sky.replaceChildren(new LimaLights(lightsOn(PLANETS, save, calmMode)).element);
  }

  /** Also runs again after the save was erased, because Continue has to go. */
  function fill(): void {
    if (save.exists) {
      menu.replaceChildren(
        button('Continue', goOn, 'button button--main'),
        button('New Game', askNewGame),
        ...always,
      );
      showProgress();
    } else {
      menu.replaceChildren(button('New Game', askNewGame, 'button button--main'), ...always);
      sky.replaceChildren();
      note.replaceChildren(save.loadStatus === 'broken' ? BROKEN_SAVE : WELCOME);
    }
  }
  fill();

  // The same letters again, only as light. A mask shows the part of them that is next to the mouse.
  const shine = lettering('Gargantua', { banded: true, className: 'title__shine' });
  shine.setAttribute('aria-hidden', 'true');
  const name = el('h1', { className: 'title__name' }, lettering('Gargantua', { banded: true, animated: true }), shine);
  const screen = el(
    'section',
    { className: 'screen title', attributes: { 'aria-label': 'Title screen' } },
    sky,
    name,
    note,
    !save.isStoring && el('p', { className: 'title__note title__note--warning', text: NOT_SAVING }),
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
    el('p', { className: 'title__version', text: `Version ${version}` }),
    button('Credits', () => openCredits(app), 'button button--small title__credits'),
  );

  screen.addEventListener('pointermove', (event) => {
    const { x, y } = placeIn(screen, event);
    actions.onLook(x, y);
    name.style.setProperty('--mx', `${x - name.offsetLeft}px`);
    name.style.setProperty('--my', `${y - name.offsetTop}px`);
  });
  screen.addEventListener('pointerdown', (event) => {
    if (event.target instanceof Element && event.target.closest('button, a, input')) return;
    const { x, y } = placeIn(screen, event);
    actions.onTouch(x, y);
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
    onGone: () => {
      window.clearTimeout(idle);
      for (const sign of signs) window.removeEventListener(sign, wake);
    },
  });
}
