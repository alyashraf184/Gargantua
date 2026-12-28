import { clockText } from '../logic/format';
import '../styles/missionBox.css';
import { el } from './dom';
import { picture, svg } from './svg';

/** What the box says right now. */
export interface MissionState {
  title: string;
  /** What to do now. */
  text: string;
  /** How many of the things to find are found. Only while collecting. */
  found?: { count: number; total: number };
  /** Seconds left, if there is a countdown. */
  left?: number;
  isDone: boolean;
}

/** In the last seconds the countdown looks more urgent. */
const HURRY_SECONDS = 10;

/** What to do next, how far you are, and how much time is left. */
export class MissionBox {
  readonly element: HTMLElement;
  private readonly title = el('p', { className: 'eyebrow' });
  private readonly text = el('p', { className: 'mission__text', attributes: { role: 'status' } });
  private readonly count = el('span', { className: 'mission__count' });
  private readonly clock = el('p', { className: 'mission__clock', attributes: { role: 'timer' } });
  private shown = '';

  constructor() {
    this.element = el(
      'div',
      { className: 'hud-box mission' },
      this.title,
      el('div', { className: 'mission__row' }, this.text, this.count),
      this.clock,
    );
  }

  /** Fine to call every frame. */
  set({ title, text, found, left, isDone }: MissionState): void {
    const seconds = left === undefined ? undefined : Math.ceil(left);
    const next = [title, text, found?.count, seconds, isDone].join('|');
    if (next === this.shown) return;
    this.shown = next;

    this.title.textContent = isDone ? 'Mission done' : title;
    // Only a real change is read out loud, and not every tick of the clock.
    const words = isDone ? title : text;
    if (this.text.textContent !== words) this.text.textContent = words;
    this.count.hidden = found === undefined;
    if (found) this.count.textContent = `${found.count} of ${found.total}`;
    this.clock.hidden = seconds === undefined;
    if (seconds !== undefined) this.clock.textContent = clockText(seconds);
    this.element.classList.toggle('mission--hurry', seconds !== undefined && seconds <= HURRY_SECONDS);
    this.element.classList.toggle('mission--done', isDone);
  }
}

export type Side = 'left' | 'right' | 'up' | 'down';

/** What the arrow points to. Without a side, there is no arrow. */
export interface Pointer {
  side: Side | undefined;
  word: string;
  isUrgent: boolean;
  /** For up and down: how far from the left edge of the screen. */
  x?: number;
}

/** An arrow above or below never leaves the middle part of the screen. */
const ARROW_FROM = 430;
const ARROW_TO = 850;

/** Points to something that is not on the screen. */
export class EdgeArrow {
  readonly element: HTMLElement;
  private readonly word = el('span');
  private shown = '';

  constructor() {
    const arrow = picture('0 0 24 24', 'edge-arrow__icon', svg('path', { d: 'M8 4l9 8-9 8' }));
    this.element = el('div', { className: 'hud-box edge-arrow' }, this.word, arrow);
    this.element.hidden = true;
  }

  /** Fine to call every frame. */
  set({ side, word, isUrgent, x = 0 }: Pointer): void {
    const isAcross = side === 'left' || side === 'right';
    const left = isAcross ? '' : `${Math.round(Math.min(ARROW_TO, Math.max(ARROW_FROM, x)) / 4) * 4}px`;
    const next = `${side} ${word} ${isUrgent} ${left}`;
    if (next === this.shown) return;
    this.shown = next;
    this.element.hidden = side === undefined;
    this.element.style.left = left;
    for (const it of ['left', 'up', 'down'] as const) {
      this.element.classList.toggle(`edge-arrow--${it}`, side === it);
    }
    this.element.classList.toggle('edge-arrow--urgent', isUrgent);
    this.word.textContent = word;
  }
}
