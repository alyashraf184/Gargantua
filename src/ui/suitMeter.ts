import { COMFORT } from '../config/tuning';
import type { Hazard } from '../data/types';
import type { Place } from '../logic/comfort';
import '../styles/suitMeter.css';
import { el } from './dom';
import { picture, svg } from './svg';

interface Feeling {
  /** Used while the meter is above this level. */
  above: number;
  word: string;
}

const FEELINGS: Readonly<Record<Hazard['kind'], readonly Feeling[]>> = {
  cold: [
    { above: 0.75, word: 'Cozy' },
    { above: 0.35, word: 'Chilly' },
    { above: -1, word: 'Too cold' },
  ],
  heat: [
    { above: 0.75, word: 'Warm' },
    { above: 0.35, word: 'Hot' },
    { above: -1, word: 'Too hot' },
  ],
  air: [
    { above: 0.6, word: 'Lots of air' },
    { above: 0.35, word: 'Less air' },
    { above: -1, word: 'Little air!' },
  ],
};

const RECOVERING: Readonly<Record<Hazard['kind'], string>> = {
  cold: 'Warming up',
  heat: 'Cooling down',
  air: 'Breathing in',
};

/** Lava is not the only thing that nobody should stand in. */
const IN_A_POOL: Readonly<Record<Hazard['kind'], string>> = {
  cold: 'Icy water!',
  heat: 'Hot feet!',
  air: 'Hot feet!',
};

/** The words next to the bar, so nobody has to judge it by its color. */
export function feelingWord(level: number, place: Place, kind: Hazard['kind']): string {
  if (place === 'safe') return RECOVERING[kind];
  if (place === 'pool') return IN_A_POOL[kind];
  return FEELINGS[kind].find(({ above }) => level > above)?.word ?? '';
}

/** Above this level all is well, and the meter stays away. */
const SHOWS_BELOW = 0.75;

/** A small bar that shows how comfortable the suit is. Hidden when all is well. */
export class SuitMeter {
  readonly element: HTMLElement;
  private readonly bar = el('span', { className: 'suit__fill' });
  private readonly word = el('span', { className: 'suit__word' });
  private shown = '';

  constructor(private readonly kind: Hazard['kind']) {
    const helmet = picture(
      '0 0 24 24',
      'suit__icon',
      svg('path', { d: 'M4 13a8 8 0 0 1 16 0v3a4 4 0 0 1-4 4H8a4 4 0 0 1-4-4Z' }),
      svg('path', { d: 'M8 13a4 4 0 0 1 8 0v1a1.5 1.5 0 0 1-1.5 1.5h-5A1.5 1.5 0 0 1 8 14Z' }),
    );
    this.element = el(
      'div',
      { className: `hud-box suit suit--${kind}`, attributes: { role: 'group', 'aria-label': 'Suit' } },
      helmet,
      el('span', { className: 'suit__bar' }, this.bar),
      this.word,
    );
    this.element.hidden = true;
  }

  set(level: number, place: Place): void {
    const percent = Math.round(level * 100);
    const word = feelingWord(level, place, this.kind);
    const next = `${percent} ${word}`;
    // This runs on every frame, so only touch the page if something changed.
    if (next === this.shown) return;
    this.shown = next;

    this.element.hidden = level > SHOWS_BELOW && place !== 'pool';
    this.element.classList.toggle('suit--low', level < COMFORT.warnBelow && place !== 'safe');
    this.bar.style.width = `${percent}%`;
    if (this.word.textContent !== word) this.word.textContent = word;
  }
}
