import type { GameAudio } from '../audio/gameAudio';
import { RealMouse } from '../logic/realMouse';
import '../styles/feel.css';
import { el, placeIn } from './dom';
import { picture, svg } from './svg';

/**
 * The small things that make menus feel alive: a light that follows the mouse, a soft
 * tick for every button you pass, a ripple where you press, a little star that glides
 * from button to button, and key caps that go down with the real keys.
 *
 * It listens to the whole layer from outside. No menu has to know about it.
 */

/** Everything you can press or switch. */
const CONTROLS = 'button, .switch, .slider, a[href]';
/** Whatever has an edge that can catch the light. */
const LIT = '.button, .hud__button, .upgrade, .logbook__tab, .panel, .lit';
/** Two ticks closer together than this would sound like a rattle. In milliseconds. */
const TICK_PAUSE = 55;
/** A window that opens puts the focus somewhere. That is not a step of the player. */
const SETTLE = 160;
/** Ticks go up and down this many steps of the ladder, by the place of the button on the screen. */
const HIGH = 0.75;
const RIPPLE_MS = 560;
const DUST = { pieces: 22, every: 17, ms: 820 };

/** What stands on the key caps in our texts, for every real key. */
const CAPS: Readonly<Record<string, string>> = {
  Space: 'Space', Escape: 'Esc', Enter: 'Enter', NumpadEnter: 'Enter', Tab: 'Tab', F11: 'F11',
  ArrowUp: '↑', ArrowDown: '↓', ArrowLeft: '←', ArrowRight: '→',
};
const capOf = (code: string): string | undefined => CAPS[code] ?? /^Key([A-Z])$/.exec(code)?.[1];

export class Feel {
  private lastTick = 0;
  private lastControl: Element | undefined;
  private readonly star = picture('-12 -12 24 24', 'guide-star', svg('path', { d: 'M0-11C1.4-3 3-1.4 11 0 3 1.4 1.4 3 0 11-1.4 3-3 1.4-11 0-3-1.4-1.4-3 0-11Z' }));
  private readonly dust: HTMLElement[] = [];
  private nextDust = 0;
  private dustFrom = { x: 0, y: 0 };
  private readonly mouse = new RealMouse();

  /** @param root the layer with all menus */
  constructor(
    private readonly root: HTMLElement,
    private readonly audio: Pick<GameAudio, 'play'>,
    /** True while the player wants less motion. */
    private readonly isStill: () => boolean,
    /** Undefined while no menu is open. Otherwise, the moment when the newest one was opened. */
    private readonly menuSince: () => number | undefined,
  ) {
    const layer = el('div', { className: 'dust', attributes: { 'aria-hidden': 'true' } });
    for (let i = 0; i < DUST.pieces; i++) this.dust.push(el('i', { className: 'dust__piece' }));
    layer.append(...this.dust);
    root.after(layer);

    // The whole window, because we also have to know where the mouse rests before a menu opens.
    window.addEventListener('pointermove', this.followMouse, { passive: true });
    root.addEventListener('focusin', this.focus);
    root.addEventListener('pointerdown', this.press);
    // "capture", because menus keep some of these keys for themselves.
    window.addEventListener('keydown', this.keyDown, { capture: true });
    window.addEventListener('keyup', this.keyUp, { capture: true });
    window.addEventListener('blur', () => {
      this.liftAll();
      this.mouse.forget();
    });
  }

  /** Lets the mouse light up whatever is below it, and choose it. */
  private readonly followMouse = (event: PointerEvent): void => {
    const { target, clientX, clientY } = event;
    if (!this.mouse.hasMoved(event) || !(target instanceof Element)) return;
    if (!this.root.contains(target)) {
      this.lastControl = undefined;
      return;
    }
    if (event.pointerType !== 'touch') this.choose(target);
    let lit = target.closest<HTMLElement>(LIT);
    // A button in a window lights up together with the edge of the window.
    for (let i = 0; lit && i < 2; i++) {
      const { x, y } = placeIn(lit, event);
      lit.style.setProperty('--x', `${Math.round(x)}px`);
      lit.style.setProperty('--y', `${Math.round(y)}px`);
      lit = lit.parentElement?.closest<HTMLElement>(LIT) ?? null;
    }
    if (this.menuSince() !== undefined && !this.isStill()) this.dropDust(clientX, clientY);
  };

  private choose(target: Element): void {
    const control = target.closest<HTMLElement>(CONTROLS);
    if (!control) {
      this.lastControl = undefined;
      return;
    }
    if (control === this.lastControl) return;
    this.lastControl = control;
    if (control.matches(':disabled')) return;
    // In a list of buttons there is only one that is chosen, whoever moves it: the mouse or the keys.
    if (control.closest('.menu') && control !== document.activeElement) control.focus({ preventScroll: true });
    else this.tick(control);
  }

  private readonly focus = ({ target }: FocusEvent): void => {
    if (!(target instanceof HTMLElement) || !target.matches(CONTROLS)) return;
    const { menu, isNew } = { menu: target.closest<HTMLElement>('.menu'), isNew: this.isSettling };
    if (menu) this.guide(menu, target, isNew);
    if (!isNew) this.tick(target);
  };

  private get isSettling(): boolean {
    const since = this.menuSince();
    return since === undefined || performance.now() - since < SETTLE;
  }

  /** The higher up on the screen, the higher the note. */
  private tick(control: Element): void {
    const now = performance.now();
    if (now - this.lastTick < TICK_PAUSE) return;
    this.lastTick = now;
    const { top } = control.getBoundingClientRect();
    this.audio.play('hover', { strength: HIGH * Math.min(1, Math.max(0, 1 - top / window.innerHeight)) });
  }

  /** The little star next to the chosen button. It flies there from the last one. */
  private guide(menu: HTMLElement, button: HTMLElement, isNew: boolean): void {
    const { star } = this;
    if (star.parentElement !== menu) menu.append(star);
    star.classList.toggle('guide-star--new', isNew);
    star.style.setProperty('--to', `${button.offsetTop + button.offsetHeight / 2}px`);
    star.style.setProperty('--left', `${button.offsetLeft}px`);
  }

  private readonly press = (event: PointerEvent): void => {
    const { target } = event;
    if (!(target instanceof Element)) return;
    const button = target.closest<HTMLElement>('.button, .hud__button, .logbook__tab');
    if (button && !button.matches(':disabled')) this.ripple(button, placeIn(button, event));
  };

  /** A ring of light that runs outward from the spot that was pressed. */
  private ripple(button: HTMLElement, { x, y }: { x: number; y: number }): void {
    if (this.isStill()) return;
    const ring = el('span', { className: 'ripple', attributes: { 'aria-hidden': 'true' } });
    ring.style.left = `${x}px`;
    ring.style.top = `${y}px`;
    button.append(ring);
    const size = Math.hypot(button.offsetWidth, button.offsetHeight) * 2.1;
    const spreads = [
      { width: '0px', height: '0px', opacity: 0.6 },
      { width: `${size}px`, height: `${size}px`, opacity: 0 },
    ];
    ring.animate(spreads, { duration: RIPPLE_MS, easing: 'cubic-bezier(0.2, 0.7, 0.3, 1)' }).onfinish = () => ring.remove();
  }

  private readonly keyDown = ({ code, repeat }: KeyboardEvent): void => {
    if (repeat) return;
    const cap = capOf(code);
    if (cap) for (const it of this.capsNamed(cap)) it.classList.add('is-down');
    const { activeElement: button } = document;
    const isPress = code === 'Enter' || code === 'NumpadEnter' || code === 'Space';
    if (isPress && button instanceof HTMLElement && button.matches('.button') && this.root.contains(button)) {
      this.ripple(button, { x: button.offsetWidth / 2, y: button.offsetHeight / 2 });
    }
  };

  private readonly keyUp = ({ code }: KeyboardEvent): void => {
    const cap = capOf(code);
    if (cap) for (const it of this.capsNamed(cap)) it.classList.remove('is-down');
  };

  private liftAll(): void {
    for (const it of this.root.querySelectorAll('.is-down')) it.classList.remove('is-down');
  }

  private capsNamed(cap: string): Element[] {
    return [...this.root.querySelectorAll('kbd, [data-key]')].filter(
      (it) => (it.getAttribute('data-key') ?? it.textContent) === cap,
    );
  }

  /** Tiny lights that stay behind the pointer for a moment, but only in menus. */
  private dropDust(x: number, y: number): void {
    if (Math.hypot(x - this.dustFrom.x, y - this.dustFrom.y) < DUST.every) return;
    this.dustFrom = { x, y };
    const piece = this.dust[this.nextDust];
    this.nextDust = (this.nextDust + 1) % this.dust.length;
    const [side, down, size] = [(Math.random() - 0.5) * 26, 8 + Math.random() * 22, 0.5 + Math.random() * 0.8];
    const from = `translate(${x + (Math.random() - 0.5) * 8}px, ${y + (Math.random() - 0.5) * 8}px)`;
    piece.animate(
      [
        { transform: `${from} scale(${size})`, opacity: 0.75 },
        { transform: `${from} translate(${side}px, ${down}px) scale(0.1)`, opacity: 0 },
      ],
      { duration: DUST.ms * (0.7 + Math.random() * 0.5), easing: 'ease-out' },
    );
  }
}
