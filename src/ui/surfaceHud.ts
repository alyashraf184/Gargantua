import type { Prompt } from '../logic/prompts';
import type { Planet, Tag } from '../data/types';
import type { Place } from '../logic/comfort';
import type { Services } from '../services';
import '../styles/surfaceHud.css';
import { pebbles } from './agate';
import { el } from './dom';
import { lettering } from './lettering';
import { SuitMeter } from './suitMeter';
import { tagBadge } from './tag';

export interface HudActions {
  onLogbook(): void;
  onReality(): void;
  onPause(): void;
}

/** What each tag turns into in Reality View. */
const LOOKS_LIKE: Readonly<Record<Tag, string>> = {
  measured: 'full color',
  theory: 'dashed outline',
  imagined: 'faint wireframe',
};

/** A small mouse button that shows its key. It never takes the keyboard. */
function hudButton(text: string, key: string, onClick: () => void): HTMLButtonElement {
  const button = el(
    'button',
    { className: 'hud-box hud__button', attributes: { type: 'button', tabindex: '-1' }, onClick },
    text,
    el('kbd', { text: key }),
  );
  // Without this, Space would press the button again instead of jumping.
  button.addEventListener('mousedown', (event) => event.preventDefault());
  return button;
}

function legend(): HTMLElement {
  return el(
    'div',
    { className: 'hud-box hud__legend' },
    el('p', { className: 'eyebrow', text: 'What is real here?' }),
    ...(['measured', 'theory', 'imagined'] as const).map((tag) =>
      el('p', { className: 'hud__legend-row' }, tagBadge(tag), el('span', { text: LOOKS_LIKE[tag] })),
    ),
  );
}

/** Everything that lies on top of the picture while walking on a planet. */
export class SurfaceHud {
  private readonly root: HTMLElement;
  private readonly scans = el('p', { className: 'hud__scans' });
  private readonly suit: SuitMeter;
  private readonly prompt = el('p', {
    className: 'hud-box hud__prompt',
    attributes: { role: 'status' },
  });
  private readonly legend = legend();
  private readonly realityButton: HTMLButtonElement;
  private readonly remove: () => void;
  private shownPrompt = '';

  constructor(app: Services, planet: Planet, actions: HudActions) {
    this.suit = new SuitMeter(planet.hazard.kind);
    this.realityButton = hudButton('Reality View', 'R', actions.onReality);
    this.root = el(
      'div',
      { className: 'hud' },
      el(
        'div',
        { className: 'hud__corner' },
        el('div', { className: 'hud-box' }, lettering(planet.name), this.scans),
        this.suit.element,
      ),
      el(
        'div',
        { className: 'hud__buttons' },
        hudButton('Logbook', 'L', actions.onLogbook),
        this.realityButton,
        hudButton('Pause', 'Esc', actions.onPause),
      ),
      this.legend,
      this.prompt,
    );
    this.setScans(0, planet.targets.length);
    this.setPrompt(null);
    this.setReality(false);
    this.remove = app.ui.attach(this.root);
  }

  setScans(found: number, total: number): void {
    this.scans.replaceChildren(pebbles(found, total), `${found} of ${total} found`);
  }

  /** `level` is 1 when the suit is perfectly comfortable and 0 when it is not. */
  setComfort(level: number, place: Place): void {
    this.suit.set(level, place);
  }

  /** One short hint near the bottom, or null for none. Fine to call every frame. */
  setPrompt(content: Prompt | null): void {
    const next = content ? `${content.keys.join(' ')} ${content.text}` : '';
    if (next === this.shownPrompt) return;
    this.shownPrompt = next;
    this.prompt.hidden = content === null;
    this.prompt.replaceChildren(
      ...(content ? [...content.keys.map((key) => el('kbd', { text: key })), content.text] : []),
    );
  }

  /** Shows the legend and marks the button while Reality View is on. */
  setReality(on: boolean): void {
    this.legend.hidden = !on;
    this.realityButton.setAttribute('aria-pressed', String(on));
  }

  /** Fades everything away for a quiet moment, and brings it back. */
  setQuiet(isQuiet: boolean): void {
    this.root.classList.toggle('hud--quiet', isQuiet);
  }

  destroy(): void {
    this.remove();
  }
}
