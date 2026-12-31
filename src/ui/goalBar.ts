import type { Goal } from '../logic/goal';
import { clockText } from '../logic/format';
import '../styles/goalBar.css';
import { el } from './dom';
import type { Obstacle } from './obstacles';
import { ReadingTimer } from './readingTimer';
import type { UiLayer } from './uiLayer';

/** A new goal stands in the middle of the picture for this long, before it moves to its place. */
const BIG_SECONDS = 2.3;
/** In the last seconds a countdown looks more urgent. */
const HURRY_SECONDS = 10;
/** Something hidden can be this many steps away. */
const LOUD_STEPS = 6;

/**
 * The one thing to do right now. A new goal comes up big in the middle, and then it
 * moves to the upper edge. There it stays, whatever else happens on the screen.
 */
export class GoalBar implements Obstacle {
  readonly element: HTMLElement;
  private readonly about = el('p', { className: 'goal__about' });
  private readonly text = el('p', { className: 'goal__text', attributes: { role: 'status' } });
  private readonly count = el('span', { className: 'goal__count' });
  private readonly clock = el('span', { className: 'goal__clock', attributes: { role: 'timer' } });
  private readonly loud = el('span', { className: 'goal__loud', attributes: { 'aria-hidden': 'true' } });
  private readonly timer: ReadingTimer;
  private readonly remove: () => void;
  private shown = '';
  private words = '';

  /** @param place some screens already have something else at the upper edge */
  constructor(ui: UiLayer, place: 'surface' | 'map' | 'flight' | 'landing' = 'surface') {
    this.loud.append(...Array.from({ length: LOUD_STEPS }, () => el('i')));
    this.element = el(
      'div',
      { className: `goal goal--${place}` },
      this.about,
      el('div', { className: 'goal__row' }, this.text, this.count, this.loud, this.clock),
    );
    this.element.hidden = true;
    this.timer = new ReadingTimer(ui);
    this.remove = ui.attach(this.element);
  }

  /** Fine to call every frame. */
  set({ about, text, found, left, loudness, isSoft }: Goal): void {
    const seconds = left === undefined ? undefined : Math.ceil(left);
    const loud = loudness === undefined ? undefined : Math.round(loudness * LOUD_STEPS);
    const next = [about, text, found?.count, found?.total, seconds, loud].join('|');
    if (next === this.shown) return;
    this.shown = next;
    this.element.hidden = false;
    this.about.textContent = about;
    this.count.hidden = found === undefined;
    if (found) this.count.textContent = `${found.count} of ${found.total}`;
    this.clock.hidden = seconds === undefined;
    if (seconds !== undefined) this.clock.textContent = clockText(seconds);
    this.loud.hidden = loud === undefined;
    [...this.loud.children].forEach((bar, i) => bar.classList.toggle('is-on', i < (loud ?? 0)));
    this.element.classList.toggle('goal--hurry', seconds !== undefined && seconds <= HURRY_SECONDS);
    if (this.words === `${about}|${text}`) return;
    this.words = `${about}|${text}`;
    // Only a new goal is read out loud, and not every tick of the clock.
    this.text.textContent = text;
    if (isSoft) this.settle();
    else this.announce();
  }

  /** The picture belongs to the sky for a moment. The goal steps back, but it never goes away. */
  setQuiet(isQuiet: boolean): void {
    this.element.classList.toggle('goal--quiet', isQuiet);
  }

  destroy(): void {
    this.timer.stop();
    this.remove();
  }

  private announce(): void {
    const { classList } = this.element;
    // It has to be in the middle at once, and only the way back up is slow.
    classList.remove('goal--settles');
    classList.add('goal--big');
    this.timer.start(BIG_SECONDS, () => this.settle());
  }

  private settle(): void {
    this.timer.stop();
    this.element.classList.add('goal--settles');
    this.element.classList.remove('goal--big');
  }
}
