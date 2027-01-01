import { LIMA, type Voice } from '../data/story';
import { beginsWord, LETTERS } from '../logic/talk';
import type { Services } from '../services';
import '../styles/limaBox.css';
import { el } from './dom';
import type { Obstacle } from './obstacles';
import { keepNamesTogether } from './planetNames';
import { picture, svg } from './svg';

/** An old round helmet with a golden visor, and a tuft of white hair that never stays inside. */
function portrait(): SVGSVGElement {
  return picture(
    '0 0 56 56',
    'lima__face',
    svg('circle', { cx: 28, cy: 29, r: 20, fill: '#efe3cf', stroke: '#b9a58e', 'stroke-width': 2 }),
    svg('path', { d: 'M9 45c5 7 33 7 38 0l2 6H7z', fill: '#d9694f' }),
    svg('path', { d: 'M13 28c0-9 7-14 15-14s15 5 15 14-6 13-15 13-15-4-15-13z', fill: '#2a1a34' }),
    svg('path', { d: 'M17 23c3-6 9-7 13-6-1 3-7 3-9 6 3-1 7-1 9 0-4 1-9 2-13 0z', fill: '#f4ecff' }),
    svg('circle', { cx: 23, cy: 29, r: 2, fill: '#ffe9c4' }),
    svg('circle', { cx: 33, cy: 29, r: 2, fill: '#ffe9c4' }),
    svg('path', { d: 'M23 34c3 3 7 3 10 0', fill: 'none', stroke: '#ffe9c4', 'stroke-width': 1.8, 'stroke-linecap': 'round' }),
    svg('path', { d: 'M28 9V3', stroke: '#b9a58e', 'stroke-width': 2, 'stroke-linecap': 'round' }),
    svg('circle', { cx: 28, cy: 3, r: 2.4, fill: '#ffc766' }),
  );
}

/** Your own helmet: smaller, with a visor that shows the sky. */
function you(): SVGSVGElement {
  return picture(
    '0 0 56 56',
    'lima__face',
    svg('circle', { cx: 28, cy: 29, r: 20, fill: '#f4e9d8', stroke: '#c3aeab', 'stroke-width': 2 }),
    svg('path', { d: 'M9 45c5 7 33 7 38 0l2 6H7z', fill: '#e79a4b' }),
    svg('path', { d: 'M13 28c0-9 7-14 15-14s15 5 15 14-6 13-15 13-15-4-15-13z', fill: '#2a1c3b' }),
    svg('path', { d: 'M18 25c2-5 7-7 11-7', fill: 'none', stroke: '#8ff5e2', 'stroke-width': 2.4, 'stroke-linecap': 'round' }),
  );
}

const NAMES: Readonly<Record<Voice, string>> = { lima: LIMA, you: 'You', ship: 'Ship' };

/** What Lima says, one line at a time, letter by letter. It sits in the middle of the lower edge. */
export class LimaBox implements Obstacle {
  readonly element: HTMLElement;
  private readonly face = el('div', { className: 'lima__portrait' });
  private readonly name = el('p', { className: 'lima__name' });
  /** The whole line, for screen readers. They must not read it letter by letter. */
  private readonly whole = el('p', { className: 'hidden-text', attributes: { role: 'status' } });
  private readonly said = el('span');
  private readonly unsaid = el('span', { className: 'lima__unsaid' });
  private readonly remove: () => void;
  private line = '';
  /** How many letters of the line can be seen. */
  private letters = 0;

  constructor(
    private readonly app: Services,
    /** The ship looks the same everywhere, so its portrait comes from outside. */
    private readonly ship: () => SVGSVGElement,
  ) {
    const words = el('p', { className: 'lima__words', attributes: { 'aria-hidden': 'true' } }, this.said, this.unsaid);
    const key = el('kbd', { className: 'lima__key', text: 'Enter', attributes: { 'aria-hidden': 'true' } });
    this.element = el('div', { className: 'lima' }, this.face, el('div', { className: 'lima__text' }, this.name, words), key, this.whole);
    this.remove = app.ui.attach(this.element);
  }

  isShown(): boolean {
    return this.element.classList.contains('lima--on');
  }

  show(line: string, who: Voice = 'lima'): void {
    this.line = keepNamesTogether(line);
    this.name.textContent = NAMES[who];
    this.face.replaceChildren(who === 'lima' ? portrait() : who === 'you' ? you() : this.ship());
    this.element.dataset.who = who;
    this.whole.textContent = `${NAMES[who]}: ${line}`;
    this.element.classList.add('lima--on');
    this.write(0);
  }

  /**
   * @param age seconds since this line began
   * @returns true if a new word has just begun
   */
  type(age: number): boolean {
    const { line, letters } = this;
    const isAtOnce = this.app.settings.values.reducedMotion;
    const now = isAtOnce ? line.length : Math.min(line.length, Math.floor(age * LETTERS));
    if (now === letters) return false;
    this.write(now);
    return beginsWord(line, letters, now);
  }

  private write(letters: number): void {
    this.letters = letters;
    this.said.textContent = this.line.slice(0, letters);
    this.unsaid.textContent = this.line.slice(letters);
  }

  /** In Reality View, the legend stands in the lower left corner, and it needs some room. */
  makeRoom(isNeeded: boolean): void {
    this.element.classList.toggle('lima--aside', isNeeded);
  }

  hide(): void {
    this.element.classList.remove('lima--on');
    this.whole.textContent = '';
  }

  destroy(): void {
    this.remove();
  }
}
