import { PLANETS } from '../data/planets';
import { countAllFound, countAllTargets } from '../logic/progress';
import type { Settings } from '../logic/settings';
import type { Services } from '../services';
import '../styles/settingsWindow.css';
import { openConfirm } from './confirmWindow';
import { button, el } from './dom';
import type { MenuHandle } from './uiLayer';
import { windowSheet } from './window';

type SwitchName = 'reducedMotion' | 'largerText' | 'autoLand';

const SWITCHES: readonly { name: SwitchName; label: string; hint: string }[] = [
  {
    name: 'reducedMotion',
    label: 'Reduced motion',
    hint: 'Swaps shaking, warping and shimmering for slow fades.',
  },
  { name: 'largerText', label: 'Larger text', hint: 'Makes every word in the game bigger.' },
  { name: 'autoLand', label: 'Auto-land', hint: 'The ship lands itself. You enjoy the view.' },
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

function volumeRow(app: Services): HTMLElement {
  const slider = el('input', {
    className: 'slider',
    attributes: { ...describedBy('volume'), type: 'range', min: '0', max: '100', step: '5' },
  });
  const readout = el('output', { className: 'setting__value', attributes: { for: 'volume' } });
  const show = (): void => {
    const text = slider.value === '0' ? 'Silent' : `${slider.value}%`;
    readout.textContent = text;
    slider.setAttribute('aria-valuetext', text);
    slider.style.setProperty('--filled', `${slider.value}%`);
  };

  slider.value = String(Math.round(app.settings.values.volume * 100));
  show();
  slider.addEventListener('input', () => {
    app.settings.change({ volume: slider.valueAsNumber / 100 });
    show();
  });
  // "change" fires when the slider is let go, so you hear the new volume once.
  slider.addEventListener('change', () => app.audio.play('click'));
  return row('volume', 'Volume', 'Everything you hear, all at once.', slider, readout);
}

function switchRow(app: Services, { name, label, hint }: (typeof SWITCHES)[number]): HTMLElement {
  const box = el('input', {
    className: 'switch',
    attributes: { ...describedBy(name), type: 'checkbox', role: 'switch' },
  });
  const state = el('span', { className: 'setting__value', attributes: { 'aria-hidden': 'true' } });
  const show = (): void => {
    state.textContent = box.checked ? 'On' : 'Off';
  };

  box.checked = app.settings.values[name];
  show();
  box.addEventListener('change', () => {
    const change: Partial<Settings> = { [name]: box.checked };
    app.settings.change(change);
    app.audio.play('click');
    show();
  });
  return row(name, label, hint, box, state);
}

function resetRow(app: Services, onErased: () => void): HTMLElement {
  const words = el('p', { className: 'setting__hint', attributes: { role: 'status' } });
  const show = (): void => {
    words.textContent = app.save.exists
      ? 'Empties your logbook and starts you over.'
      : 'There is no saved game right now.';
    reset.disabled = !app.save.exists;
  };
  const reset = button(
    'Reset save',
    () => {
      const found = countAllFound(PLANETS, app.save.scans);
      openConfirm(app, {
        title: 'Empty your logbook?',
        text: `You found ${found} of ${countAllTargets(PLANETS)} discoveries. Once they are erased, nobody can bring them back.`,
        yes: 'Erase everything',
        no: 'Keep my logbook',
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
    { className: 'setting' },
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
}

/** Every change works at once, so there is no "save changes" button. */
export function openSettings(app: Services, options: SettingsOptions = {}): MenuHandle {
  const { onSaveErased } = options;
  const close = (): void => {
    handle.close();
    app.audio.play('close');
  };
  const done = button('Done', close, 'button button--main');
  const sheet = windowSheet(
    { label: 'Settings', className: 'settings' },
    el('h2', { className: 'heading', text: 'Settings' }),
    el(
      'div',
      { className: 'settings__rows' },
      volumeRow(app),
      ...SWITCHES.map((entry) => switchRow(app, entry)),
      onSaveErased &&
        resetRow(app, () => {
          // The reset button is switched off now, so it cannot keep the focus.
          done.focus();
          onSaveErased();
        }),
    ),
    done,
  );

  const handle = app.ui.openMenu(sheet, {
    onEscape: close,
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
