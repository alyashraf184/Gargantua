import { SCENE_FADE } from '../config/tuning';
import '../styles/curtain.css';
import { agateSlice, STONE } from './agate';
import { el } from './dom';

/**
 * A black sheet that fades in and out between scenes. While it is closed the
 * next scene can draw its art without the player seeing a half-built picture.
 * If that takes a while, a softly glowing stone shows that all is well.
 */
export class Curtain {
  private readonly element: HTMLElement;
  private busy = false;
  /** Counts up, so that an old fade cannot finish the work of a newer one. */
  private moves = 0;

  constructor(parent: HTMLElement) {
    const stone = el('div', { className: 'curtain__stone', attributes: { 'aria-hidden': 'true' } });
    // The same stone twice, first dull and then polished on top of it.
    stone.append(agateSlice(STONE.hidden, 4.2), agateSlice(STONE.plain, 4.2));
    this.element = el('div', { className: 'curtain curtain--closed' }, stone);
    parent.append(this.element);
  }

  /** True from the moment it starts closing until it begins to open again. */
  get isBusy(): boolean {
    return this.busy;
  }

  async close(): Promise<void> {
    this.busy = true;
    this.moves++;
    await this.fade(1, SCENE_FADE.outSeconds);
    this.element.classList.add('curtain--closed');
    // Painting a world blocks everything else, so let the stone start first.
    await nextPicture();
  }

  async open(): Promise<void> {
    this.busy = false;
    const move = ++this.moves;
    await this.fade(0, SCENE_FADE.inSeconds);
    if (move === this.moves) this.element.classList.remove('curtain--closed');
  }

  private fade(opacity: number, seconds: number): Promise<void> {
    this.element.style.transition = `opacity ${seconds}s ease`;
    this.element.style.opacity = String(opacity);
    return new Promise((resolve) => window.setTimeout(resolve, seconds * 1000));
  }
}

/** Waits until the browser has shown the latest changes. */
function nextPicture(): Promise<void> {
  return new Promise((resolve) => {
    requestAnimationFrame(() => requestAnimationFrame(() => resolve()));
  });
}
