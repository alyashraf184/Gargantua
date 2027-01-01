import { PLANETS } from '../data/planets';
import { warningBeforeErasing } from '../logic/losses';
import type { LevelName, Settings, SwitchName } from '../logic/settings';
import type { Services } from '../services';
import '../styles/settingsWindow.css';
import { openConfirm } from './confirmWindow';
import { button, el } from './dom';
import { canGoFullscreen, isFullscreen, toggleFullscreen, watchFullscreen } from './fullscreen';
import type { MenuHandle } from './uiLayer';
import { windowSheet } from './window';

const LEVELS: readonly { name: LevelName; label: string; hint: string }[] = [
  { name: 'volume', label: 'Volume', hint: 'Everything you hear, all at once.' },
  { name: 'music', label: 'Music', hint: 'Only the orchestra.' },
  { name: 'sounds', label: 'Sounds', hint: 'Steps, creatures, wind and warnings.' },
];

const SWITCHES: readonly { name: SwitchName; label: string; hint: string }[] = [
  { name: 'calmMode', label: 'Calm mode', hint: 'No danger, no missions. Just explore.' },
  { name: 'autoLand', label: 'Autopilot', hint: 'The ship flies and lands by itself.' },
  { name: 'largerText', label: 'Larger text', hint: 'Makes every word in the game bigger.' },
  { name: 'reducedMotion', label: 'Reduced motion', hint: 'Slow fades, no shaking or warping.' },
];

/** One line of the window: a name, a short explanation and the control. */
function row(id: string, label: string, hint: string, ...controls: HTMLElement[]): HTMLElement {
  return el(
    'div',
    { className: 'setting' },
    el(
      'label',
      { className: 'setting__words', attributes: { for: id } },
      el('span', { className: 'setting__name', text: label, attributes: { id: `${id}-name` } }),
      el('span', { className: 'setting__hint', text: hint, attributes: { id: `${id}-hint` } }),
    ),
    ...controls,
  );
}

/** Connects a control with the name and explanation next to it. */
function describedBy(id: string): Record<string, string> {
  return { id, 'aria-labelledby': `${id}-name`, 'aria-describedby': `${id}-hint` };
}

function levelRow(app: Services, { name, label, hint }: (typeof LEVELS)[number]): HTMLElement {
  const slider = el('input', {
    className: 'slider',
    attributes: { ...describedBy(name), type: 'range', min: '0', max: '100', step: '5' },
  });
  const readout = el('output', { className: 'setting__value', attributes: { for: name } });
  const show = (): void => {
    const text = slider.value === '0' ? 'Silent' : `${slider.value}%`;
    readout.textContent = text;
    slider.setAttribute('aria-valuetext', text);
    slider.style.setProperty('--filled', `${slider.value}%`);
  };

  slider.value = String(Math.round(app.settings.values[name] * 100));
  show();
  slider.addEventListener('input', () => {
    const change: Partial<Settings> = { [name]: slider.valueAsNumber / 100 };
    app.settings.change(change);
    show();
    // Every step sounds a little higher, so you hear how far you have come.
    app.audio.play('hover', { strength: slider.valueAsNumber / 125 });
  });
  // "change" fires when the slider is let go, so you hear the new volume once.
  slider.addEventListener('change', () => app.audio.play('click'));
  return row(name, label, hint, slider, readout);
}

/** @returns the whole row, and a way to show whether the switch is on. */
function switchRow(
  app: Services,
  { name, label, hint }: { name: string; label: string; hint: string },
  onFlip: (isOn: boolean) => void,
): { element: HTMLElement; set: (isOn: boolean) => void } {
  const box = el('input', {
    className: 'switch',
    attributes: { ...describedBy(name), type: 'checkbox', role: 'switch' },
  });
  const state = el('span', { className: 'setting__value', attributes: { 'aria-hidden': 'true' } });
  const set = (isOn: boolean): void => {
    box.checked = isOn;
    state.textContent = isOn ? 'On' : 'Off';
  };
  box.addEventListener('change', () => {
    set(box.checked);
    app.audio.play('toggle', { strength: Number(box.checked) });
    onFlip(box.checked);
  });
  return { element: row(name, label, hint, box, state), set };
}

function settingRow(app: Services, entry: (typeof SWITCHES)[number]): HTMLElement {
  const { element, set } = switchRow(app, entry, (isOn) => {
    const change: Partial<Settings> = { [entry.name]: isOn };
    app.settings.change(change);
  });
  set(app.settings.values[entry.name]);
  return element;
}

/** Not a saved setting. It follows the window, which can also change by itself. */
function fullscreenRow(app: Services): { element: HTMLElement; stop: () => void } {
  const words = { name: 'fullscreen', label: 'Full screen', hint: 'Only the game, from edge to edge.' };
  const { element, set } = switchRow(app, words, () => {
    // If the browser says no, the switch goes back to where it was.
    void toggleFullscreen().then(() => set(isFullscreen()));
  });
  set(isFullscreen());
  return { element, stop: watchFullscreen(set) };
}

function resetRow(app: Services, onErased: () => void): HTMLElement {
  const words = el('p', { className: 'setting__hint', attributes: { role: 'status' } });
  const show = (): void => {
    words.textContent = app.save.exists
      ? 'Erases everything and starts you over.'
      : 'There is no saved game right now.';
    reset.disabled = !app.save.exists;
  };
  const reset = button(
    'Reset save',
    () => {
      openConfirm(app, {
        title: 'Erase your saved game?',
        text: warningBeforeErasing(PLANETS, app.save),
        yes: 'Erase everything',
        no: 'Keep my game',
        onYes: () => {
          app.save.erase();
          show();
          onErased();
        },
      });
    },
    'button button--small',
  );
  show();
  return el(
    'div',
    { className: 'setting settings__save' },
    el('div', { className: 'setting__words' }, el('p', { className: 'setting__name', text: 'Saved game' }), words),
    reset,
  );
}

export interface SettingsOptions {
  /**
   * Called after the save was erased. Without it the reset button is left out,
   * because somebody has to react when the progress is suddenly gone.
   */
  onSaveErased?(): void;
  /** Called after the window has closed. */
  onClose?(): void;
}

/** Every change works at once, so there is no "save changes" button. */
export function openSettings(app: Services, options: SettingsOptions = {}): MenuHandle {
  const { onSaveErased, onClose } = options;
  const close = (): void => {
    handle.close();
    app.audio.play('close');
    onClose?.();
  };
  const done = button('Done', close, 'button button--main');
  const fullscreen = canGoFullscreen() ? fullscreenRow(app) : undefined;
  const sheet = windowSheet(
    { label: 'Settings', className: 'settings' },
    el('h2', { className: 'heading', text: 'Settings' }),
    el(
      'div',
      { className: 'settings__columns' },
      el(
        'div',
        { className: 'settings__column' },
        ...LEVELS.map((entry) => levelRow(app, entry)),
        fullscreen?.element,
      ),
      el('div', { className: 'settings__column' }, ...SWITCHES.map((entry) => settingRow(app, entry))),
    ),
    el(
      'footer',
      { className: 'settings__footer' },
      onSaveErased &&
        resetRow(app, () => {
          // The reset button is switched off now, so it cannot keep the focus.
          done.focus();
          onSaveErased();
        }),
      done,
    ),
  );

  const handle = app.ui.openMenu(sheet, {
    onEscape: close,
    onGone: fullscreen?.stop,
    onKey: (code) => {
      // Browsers only flip a switch with Space. Enter feels natural too.
      const active = document.activeElement;
      const isEnter = code === 'Enter' || code === 'NumpadEnter';
      if (!isEnter || !(active instanceof HTMLInputElement)) return false;
      if (active.type === 'checkbox') active.click();
      return true;
    },
  });
  app.audio.play('open');
  return handle;
}
