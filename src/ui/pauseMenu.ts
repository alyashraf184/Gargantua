import type { Services } from '../services';
import '../styles/pauseMenu.css';
import { button, el } from './dom';
import { openSettings } from './settingsWindow';
import type { MenuHandle } from './uiLayer';
import { windowSheet } from './window';

/** What the player is doing. It decides which keys are explained. */
type Doing = 'walking' | 'adventure' | 'flight' | 'landing' | 'last-flight';

/** What else than walking and jumping is possible on this planet, and with this suit. */
export interface Moves {
  canSwim?: boolean;
  /** In a sky without ground. */
  canFly?: boolean;
  hasJetpack?: boolean;
}

export interface PauseActions {
  doing: Doing;
  /** Set if the game paused by itself, because the player went to another window. */
  reason?: 'away';
  /** True if Enter skips the way, because the player has flown it before. */
  canSkip?: boolean;
  /** True if Enter flies home, because the mission is done. */
  canFlyHome?: boolean;
  /** The last thing the ship said, for everybody who missed it. */
  lastRadio?: string;
  /** Where the player is, and how much is found there. */
  about?: { name: string; mission?: string | undefined; counts: readonly string[] };
  /** Only on a planet. */
  moves?: Moves;
  onResume(): void;
  /** Leave out where there is no logbook. The pause menu stays open below it. */
  onLogbook?(): void;
  /** Only on a planet. The pause menu closes first. */
  onPhoto?(): void;
  onLeave(): void;
  leaveLabel: string;
  /** Needed to offer "Reset save" in the settings while playing. */
  onSaveErased?(): void;
}

interface Control {
  keys: readonly string[];
  does: string;
}

interface Controls {
  title: string;
  list: readonly Control[];
}

function onFoot({ canSwim, canFly, hasJetpack }: Moves, isDangerous: boolean, canFlyHome = false): Controls {
  const reality = { keys: ['R'], does: 'Reality View' };
  const logbook = { keys: ['L'], does: 'Logbook' };
  return {
    title: canFly ? 'With wings' : 'On foot',
    list: [
      { keys: ['A', 'D'], does: canFly ? 'Fly left and right' : 'Walk' },
      canFly ? { keys: ['Space', 'S'], does: 'Fly up and down' } : { keys: ['Space'], does: 'Jump' },
      ...(hasJetpack && !canFly ? [{ keys: ['Space'], does: 'Again in the air: jetpack' }] : []),
      ...(canSwim ? [{ keys: ['Space', 'S'], does: 'Swim up and down' }] : []),
      ...(isDangerous
        ? [{ keys: ['F'], does: 'Pulse' }, reality, { keys: ['E'], does: 'Hold to scan or use' }, logbook]
        : [{ keys: ['E'], does: 'Hold to scan' }, logbook, reality]),
      { keys: ['P'], does: 'Take a picture' },
      ...(canFlyHome ? [{ keys: ['Enter'], does: 'Fly home (mission done)' }] : []),
    ],
  };
}

const SKIP: Control = { keys: ['Enter'], does: 'Skip' };

const PILOT: Controls = {
  title: 'Flying',
  list: [
    { keys: ['W', 'S'], does: 'Up and down' },
    { keys: ['A', 'D'], does: 'Fall back and pull ahead' },
    { keys: ['F'], does: 'Pulse' },
    { keys: ['R'], does: 'Reality View' },
  ],
};

const LANDING: Controls = {
  title: 'Landing',
  list: [
    { keys: ['A', 'D'], does: 'Turn the ship' },
    { keys: ['W'], does: 'Fire the engine' },
  ],
};

const FLYING: Controls = {
  title: 'Flying',
  list: [
    { keys: ['A', 'D'], does: 'Drift left and right' },
    { keys: ['W', 'S'], does: 'Drift up and down' },
  ],
};

const CALM_WORDS: Readonly<Record<Doing, string>> = {
  walking: 'Take your time. The planet will wait.',
  adventure: 'Everything waits while you rest.',
  flight: 'Everything waits while you rest.',
  landing: 'Take your time. The planet will wait.',
  'last-flight': 'Take your time. Nothing out here is in a hurry.',
};

const withSkip = (controls: Controls, canSkip = false): Controls =>
  canSkip ? { ...controls, list: [...controls.list, SKIP] } : controls;

function controlsFor(
  { doing, moves = {}, canSkip, canFlyHome }: PauseActions,
  isAdventure: boolean,
): readonly Controls[] {
  switch (doing) {
    case 'walking':
    case 'adventure':
      return [onFoot(moves, doing === 'adventure', canFlyHome), LANDING];
    case 'flight':
      return [withSkip(PILOT, canSkip), LANDING];
    case 'landing':
      return [withSkip(LANDING, canSkip), onFoot(moves, isAdventure)];
    case 'last-flight':
      return [FLYING];
  }
}

function controlList({ title, list }: Controls): HTMLElement {
  return el(
    'div',
    {},
    el('h3', { className: 'eyebrow', text: title }),
    el(
      'dl',
      { className: 'controls' },
      ...list.map(({ keys, does }) =>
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

function placeWords({ name, mission, counts }: NonNullable<PauseActions['about']>): HTMLElement {
  return el(
    'div',
    { className: 'pause__place' },
    el('p', { text: mission ? `${name}: ${mission}` : name }),
    el('p', { className: 'soft', text: counts.join(' · ') }),
  );
}

export function openPauseMenu(app: Services, actions: PauseActions): MenuHandle {
  const { doing, reason, about, lastRadio, onLogbook, onPhoto, onSaveErased } = actions;
  const title = reason === 'away' ? 'Paused while you were away' : 'Paused';
  const closeThen = (then: () => void) => (): void => {
    handle.close();
    app.audio.play('close');
    then();
  };
  const resume = closeThen(actions.onResume);

  const sheet = windowSheet(
    { label: title, className: 'pause' },
    el(
      'div',
      { className: 'pause__menu' },
      el('h2', { className: 'heading', text: title }),
      about ? placeWords(about) : el('p', { className: 'soft', text: CALM_WORDS[doing] }),
      el(
        'nav',
        { className: 'menu', attributes: { 'aria-label': 'Pause menu' } },
        button('Resume', resume, 'button button--main'),
        onLogbook && button('Logbook', onLogbook),
        onPhoto && button('Photo mode', closeThen(onPhoto)),
        button('Settings', () => openSettings(app, { onSaveErased })),
        button(actions.leaveLabel, closeThen(actions.onLeave)),
      ),
      lastRadio && el('p', { className: 'pause__radio', text: `The ship said: “${lastRadio}”` }),
    ),
    el(
      'div',
      { className: 'pause__controls' },
      ...controlsFor(actions, !app.settings.values.calmMode).map(controlList),
      el('p', { className: 'pause__tip', text: 'The arrow keys work too, and so does a controller.' }),
    ),
  );

  const handle = app.ui.openMenu(sheet, { onEscape: resume, onGone: () => app.audio.setPaused(false) });
  app.audio.setPaused(true);
  app.audio.play('open');
  return handle;
}
