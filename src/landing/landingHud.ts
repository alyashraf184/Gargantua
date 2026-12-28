import { LANDING, VIEW } from '../config/tuning';
import { gravityNote } from '../data/landingMessages';
import type { Lander, LandingFault, SpeedAdvice } from '../logic/lander';
import '../styles/landing.css';
import { el } from '../ui/dom';
import { hudButton } from '../ui/hudButton';
import type { UiLayer } from '../ui/uiLayer';
import type { Prompt } from './promptGuide';

/** The HUD can also show who is flying, in the same spot as the hints. */
type Message = Prompt | 'autopilot';
type Advice = SpeedAdvice | LandingFault;

/** Every state has its own word and its own sign, so color is never the only clue. */
const ADVICE: Readonly<Record<Advice, { sign: string; word: string }>> = {
  safe: { sign: '✓', word: 'Safe' },
  'too-fast': { sign: '↓', word: 'Too fast' },
  'too-sideways': { sign: '↔', word: 'Too sideways' },
  'too-tilted': { sign: '↻', word: 'Too tilted' },
  brake: { sign: '!', word: 'Brake!' },
};

const MESSAGES: Readonly<Record<Message, () => HTMLElement[]>> = {
  engine: () => [text('Hold'), key('W'), text('or'), key('Space'), text('to fire the engine')],
  lean: () => [text('Lean with'), key('A'), key('D'), text('and the engine pushes you that way')],
  straighten: () => [text('Let go of'), key('A'), key('D'), text('and the ship straightens itself')],
  climbing: () => [text('The ground is the other way.')],
  autopilot: () => [text('The autopilot is landing. Enjoy the view.')],
};

const key = (name: string): HTMLElement => el('kbd', { text: name });
const text = (words: string): HTMLElement => el('span', { text: words });

/** What the instruments show in this frame. */
export interface HudState {
  lander: Lander;
  advice: Advice;
  message: Message | null;
  isAutopilot: boolean;
  /** Where the feet of the ship are on screen, and how much the view is zoomed. */
  screen: { x: number; y: number; zoom: number };
}

/** The instruments. The speed gauge travels with the ship, where the eyes are. */
export class LandingHud {
  private readonly root: HTMLElement;
  private readonly remove: () => void;

  private readonly gauge: HTMLElement;
  private readonly needle: HTMLElement;
  private readonly sign = text('');
  private readonly word = text('');
  private readonly speed = text('');

  private readonly height = text('');
  private readonly drift = text('');
  private readonly tilt = text('');
  private readonly driftRow: HTMLElement;
  private readonly tiltRow: HTMLElement;

  private readonly prompt = el('p', { className: 'landing-prompt' });
  private shownMessage: Message | null = null;

  /** @param onSkip left out on the first landing, because that one cannot be skipped */
  constructor(ui: UiLayer, planetName: string, relativeGravity: number, onSkip?: () => void) {
    this.needle = el(
      'div',
      { className: 'speed-gauge__needle' },
      el('span', { className: 'speed-gauge__word' }, this.sign, this.word),
      this.speed,
    );
    const zone = el('div', { className: 'speed-gauge__zone' });
    zone.style.height = `${gaugePlace(LANDING.safeFallSpeed) * 100}%`;
    this.gauge = el(
      'div',
      { className: 'speed-gauge' },
      el('div', { className: 'speed-gauge__track' }, zone),
      this.needle,
    );
    this.sign.className = 'landing-sign';
    this.speed.className = 'speed-gauge__number';

    this.driftRow = dial('Drift', this.drift);
    this.tiltRow = dial('Tilt', this.tilt);
    this.root = el(
      'div',
      { className: 'landing-hud' },
      el(
        'div',
        { className: 'landing-place' },
        el('p', { className: 'eyebrow', text: 'Landing on' }),
        el('h2', { className: 'heading', text: planetName }),
        el('p', { className: 'landing-note', text: gravityNote(relativeGravity) }),
      ),
      el(
        'div',
        { className: 'landing-corner' },
        el('dl', { className: 'landing-dials' }, dial('Height', this.height), this.driftRow, this.tiltRow),
        onSkip && hudButton('Skip', 'Enter', onSkip),
      ),
      this.gauge,
      this.prompt,
    );
    this.remove = ui.attach(this.root);
  }

  update({ lander, advice, message, isAutopilot, screen }: HudState): void {
    const fall = Math.max(0, -lander.vy);
    setText(this.height, `${Math.ceil(lander.height / LANDING.pixelsPerMeter)} m`);
    setText(this.speed, `${(fall / LANDING.pixelsPerMeter).toFixed(1)} m/s`);
    setText(this.sign, ADVICE[advice].sign);
    setText(this.word, ADVICE[advice].word);
    this.gauge.dataset.state = advice;
    this.needle.style.top = `${gaugePlace(fall) * 100}%`;

    const drift = Math.abs(lander.vx);
    const arrow = drift < 3 ? '' : lander.vx > 0 ? ' →' : ' ←';
    setText(this.drift, `${(drift / LANDING.pixelsPerMeter).toFixed(1)} m/s${arrow}`);
    setText(this.tilt, `${Math.abs(Math.round(lander.tilt))}°`);
    // High up, there is plenty of time to change both. A warning would only worry people.
    const isLow = lander.height < LANDING.closeHeight;
    this.driftRow.classList.toggle('dial--over', isLow && drift > LANDING.safeDrift);
    this.tiltRow.classList.toggle('dial--over', isLow && Math.abs(lander.tilt) > LANDING.safeTilt);

    // Next to the ship, but never off the edge of the screen.
    const x = Math.min(VIEW.width - 230, screen.x + 82 * screen.zoom);
    const y = Math.max(20, screen.y - 118 * screen.zoom);
    this.gauge.style.transform = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px)`;
    this.root.classList.toggle('landing-hud--autopilot', isAutopilot);
    this.showMessage(message);
  }

  /** The gauges fade away once they have nothing more to say. */
  setQuiet(isQuiet: boolean): void {
    this.root.classList.toggle('landing-hud--quiet', isQuiet);
    if (isQuiet) this.showMessage(null);
  }

  destroy(): void {
    this.remove();
  }

  private showMessage(message: Message | null): void {
    if (message === this.shownMessage) return;
    this.shownMessage = message;
    this.prompt.classList.toggle('landing-prompt--shown', message !== null);
    // Old words stay in place while they fade out.
    if (message) this.prompt.replaceChildren(...MESSAGES[message]());
  }
}

/** Where a speed sits on the gauge, from 0 (top) to 1. The safe part gets the most room. */
function gaugePlace(fallSpeed: number): number {
  const share = fallSpeed / LANDING.safeFallSpeed;
  return share <= 1 ? share * 0.45 : 0.45 + 0.55 * (1 - Math.exp(-(share - 1) / 1.7));
}

function dial(name: string, value: HTMLElement): HTMLElement {
  return el(
    'div',
    { className: 'dial' },
    el('dt', { text: name }),
    el('dd', {}, value, el('span', { className: 'dial__warning', text: 'Too much' })),
  );
}

/** Changing text on a page costs time, so only do it when the words are new. */
function setText(element: HTMLElement, words: string): void {
  if (element.textContent !== words) element.textContent = words;
}
