import type { Services } from '../services';
import '../styles/pauseMenu.css';
import { button, el } from './dom';
import { openSettings } from './settingsWindow';
import type { MenuHandle } from './uiLayer';
import { windowSheet } from './window';

export interface PauseActions {
  onResume(): void;
  /** Leave out where there is no logbook. The pause menu stays open below it. */
  onLogbook?(): void;
  onLeave(): void;
  leaveLabel: string;
  /** Needed to offer "Reset save" in the settings while playing. */
  onSaveErased?(): void;
}

interface Control {
  keys: readonly string[];
  does: string;
}

const ON_FOOT: readonly Control[] = [
  { keys: ['A', 'D'], does: 'Walk' },
  { keys: ['Space'], does: 'Jump' },
  { keys: ['E'], does: 'Hold to scan' },
  { keys: ['L'], does: 'Logbook' },
  { keys: ['R'], does: 'Reality View' },
];

const LANDING: readonly Control[] = [
  { keys: ['A', 'D'], does: 'Turn the ship' },
  { keys: ['W'], does: 'Fire the thruster' },
];

function controlList(title: string, controls: readonly Control[]): HTMLElement {
  return el(
    'div',
    {},
    el('h3', { className: 'eyebrow', text: title }),
    el(
      'dl',
      { className: 'controls' },
      ...controls.map(({ keys, does }) =>
        el(
          'div',
          { className: 'controls__row' },
          el('dt', {}, ...keys.map((key) => el('kbd', { text: key }))),
          el('dd', { text: does }),
        ),
      ),
    ),
  );
}

export function openPauseMenu(app: Services, actions: PauseActions): MenuHandle {
  const { onLogbook, onSaveErased } = actions;
  const closeThen = (then: () => void) => (): void => {
    handle.close();
    app.audio.play('close');
    then();
  };
  const resume = closeThen(actions.onResume);

  const sheet = windowSheet(
    { label: 'Paused', className: 'pause' },
    el(
      'div',
      { className: 'pause__menu' },
      el('h2', { className: 'heading', text: 'Paused' }),
      el('p', { className: 'soft', text: 'Take your time. The planet will wait.' }),
      el(
        'nav',
        { className: 'menu', attributes: { 'aria-label': 'Pause menu' } },
        button('Resume', resume, 'button button--main'),
        onLogbook && button('Logbook', onLogbook),
        button('Settings', () => openSettings(app, { onSaveErased })),
        button(actions.leaveLabel, closeThen(actions.onLeave)),
      ),
    ),
    el(
      'div',
      { className: 'pause__controls' },
      controlList('On foot', ON_FOOT),
      controlList('Landing', LANDING),
      el('p', { className: 'pause__tip', text: 'The arrow keys work too.' }),
    ),
  );

  const handle = app.ui.openMenu(sheet, { onEscape: resume });
  app.audio.play('open');
  return handle;
}
