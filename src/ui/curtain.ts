import { SCENE_FADE, VIEW } from '../config/tuning';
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
  /** Without this, a browser cannot change the size of the circle step by step. Then it only fades. */
  private readonly canCircle = 'registerProperty' in CSS;
  /** Counts up, so that an old fade cannot finish the work of a newer one. */
  private moves = 0;

  /** @param isStill reduced motion: only a calm fade */
  constructor(
    parent: HTMLElement,
    private readonly isStill: () => boolean,
  ) {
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

  /**
   * @param around something in the picture. With it, a circle closes around it, like at the
   * end of an old film. Without it, the picture simply gets dark.
   */
  async close(around?: { x: number; y: number }): Promise<void> {
    this.busy = true;
    this.moves++;
    if (around && this.canCircle && !this.isStill()) await this.circle(around, 'closes');
    else await this.fade(1, SCENE_FADE.outSeconds);
    this.element.classList.add('curtain--closed');
    // Painting a world blocks everything else, so let the stone start first.
    await nextPicture();
  }

  /** @param around where a circle opens, if the next picture begins with something important */
  async open(around?: { x: number; y: number }): Promise<void> {
    this.busy = false;
    const move = ++this.moves;
    if (around && this.canCircle && !this.isStill()) await this.circle(around, 'opens');
    else await this.fade(0, SCENE_FADE.inSeconds);
    if (move === this.moves) this.element.classList.remove('curtain--closed');
  }

  private async circle({ x, y }: { x: number; y: number }, way: 'opens' | 'closes'): Promise<void> {
    const { style, classList, offsetWidth } = this.element;
    // This sheet has the real size of the window, and not our 1280 by 720.
    const scale = offsetWidth / VIEW.width;
    // From there, it has to reach the corner that is farthest away.
    const widest = (Math.hypot(Math.max(x, VIEW.width - x), Math.max(y, VIEW.height - y)) + 20) * scale;
    const [from, to, seconds] = way === 'closes' ? [widest, 0, SCENE_FADE.circleOutSeconds] : [0, widest, SCENE_FADE.circleInSeconds];
    style.transition = 'none';
    style.opacity = '1';
    style.setProperty('--circle-x', `${x * scale}px`);
    style.setProperty('--circle-y', `${y * scale}px`);
    style.setProperty('--circle', `${from}px`);
    classList.add('curtain--circle');
    // Reading a size makes the browser start from here, and not from the old place.
    void this.element.offsetWidth;
    style.transition = `--circle ${seconds}s ${way === 'closes' ? 'cubic-bezier(0.55, 0, 0.75, 0.6)' : 'cubic-bezier(0.3, 0.1, 0.3, 1)'}`;
    style.setProperty('--circle', `${to}px`);
    const move = this.moves;
    await new Promise((resolve) => window.setTimeout(resolve, seconds * 1000));
    if (move !== this.moves) return;
    classList.remove('curtain--circle');
    style.transition = 'none';
    style.opacity = way === 'closes' ? '1' : '0';
  }

  private fade(opacity: number, seconds: number): Promise<void> {
    this.element.classList.remove('curtain--circle');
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
