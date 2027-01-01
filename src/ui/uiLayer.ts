import { VIEW } from '../config/tuning';

export interface MenuOptions {
  /** What the Esc key does while this menu is on top. */
  onEscape?: () => void;
  /** Extra keys this menu listens to. Return true if the key was used. */
  onKey?: (code: string) => boolean;
  /**
   * A long part that scrolls, if there is one. It needs tabindex="0". The up
   * and down keys then scroll it instead of moving between buttons.
   */
  scrollArea?: HTMLElement;
  /**
   * For windows that open by surprise: for this long they ignore every key, so
   * that somebody who was just steering cannot close them unseen.
   */
  settleMs?: number;
  /** Runs once when the menu is gone, no matter who closed it. */
  onGone?: () => void;
}

/** A window that was closed fades away in this time. See window.css. */
const LEAVING_MS = 210;

/** The second half of a double click must not press something in a new window. */
const IGNORE_CLICKS_MS = 300;

export interface MenuHandle {
  readonly element: HTMLElement;
  readonly isOpen: boolean;
  close(): void;
}

interface OpenMenu extends MenuOptions {
  element: HTMLElement;
  /** What had keyboard focus before, so we can give it back on close. */
  previousFocus: Element | null;
  /** The last thing in this menu that had the focus. */
  lastFocus?: HTMLElement;
  openedAt: number;
  close(): void;
}

const FOCUSABLE =
  'button:not([disabled]), a[href], input:not([disabled]), summary, [tabindex="0"]:not(button)';

/** These press the button that has the focus. */
const PRESSING_KEYS = new Set(['Space', 'Enter', 'NumpadEnter']);

const SCROLL_KEYS = new Set(['ArrowUp', 'ArrowDown', 'PageUp', 'PageDown', 'Home', 'End']);

const ARROWS: Record<string, { x: number; y: number }> = {
  ArrowLeft: { x: -1, y: 0 },
  ArrowRight: { x: 1, y: 0 },
  ArrowUp: { x: 0, y: -1 },
  ArrowDown: { x: 0, y: 1 },
};

/**
 * The layer of real HTML that sits on top of the game picture.
 *
 * Menus and text are HTML instead of drawings because HTML text stays sharp at
 * any size, links work, and keyboards and screen readers already understand it.
 */
export class UiLayer {
  private readonly menus: OpenMenu[] = [];

  constructor(private readonly root: HTMLElement) {
    // "capture" means we see each key before the game does.
    window.addEventListener('keydown', this.handleKey, { capture: true });
    root.addEventListener('click', this.handleClick, { capture: true });
    root.addEventListener('focusin', this.rememberFocus);
  }

  /** While a menu is open, the game itself must not react to keys. */
  get isMenuOpen(): boolean {
    return this.menus.length > 0;
  }

  /** How many windows lie on top of each other. */
  get openMenus(): number {
    return this.menus.length;
  }

  /** While the next scene is on its way, no key and no click does anything. */
  get isAsleep(): boolean {
    return this.root.inert;
  }

  setAsleep(isAsleep: boolean): void {
    // "inert" is how a browser switches off a part of a page.
    this.root.inert = isAsleep;
  }

  closeAll(): void {
    for (const menu of [...this.menus].reverse()) menu.close();
  }

  /** Show something that never takes the keyboard, like the scan counter. */
  attach(element: HTMLElement | SVGSVGElement): () => void {
    this.root.append(element);
    return () => element.remove();
  }

  /** Show a menu, card or window. The newest one gets the keyboard. */
  openMenu(element: HTMLElement, options: MenuOptions = {}): MenuHandle {
    const close = (): void => {
      const index = this.menus.indexOf(menu);
      if (index === -1) return;
      this.menus.splice(index, 1);
      this.takeAway(element);
      if (menu.previousFocus instanceof HTMLElement && menu.previousFocus.isConnected) {
        menu.previousFocus.focus({ preventScroll: true });
      }
      menu.onGone?.();
    };
    const menu: OpenMenu = {
      ...options,
      element,
      previousFocus: document.activeElement,
      openedAt: performance.now(),
      close,
    };
    this.menus.push(menu);
    this.root.append(element);
    this.focusFirst(element);

    const menus = this.menus;
    return {
      element,
      close,
      get isOpen() {
        return menus.includes(menu);
      },
    };
  }

  /** When the newest menu was opened, or undefined if there is none. */
  get newestSince(): number | undefined {
    return this.menus.at(-1)?.openedAt;
  }

  /** A window is closed at once, and only its picture needs a moment to go away. */
  private takeAway(element: HTMLElement): void {
    const isQuick = this.isAsleep || !element.classList.contains('screen--dim') || this.root.classList.contains('reduced-motion');
    if (isQuick) return element.remove();
    element.inert = true;
    element.classList.add('is-leaving');
    window.setTimeout(() => element.remove(), LEAVING_MS);
  }

  /** Scrolls the long part of the newest menu, if it has one. For controllers. */
  scrollBy(pixels: number): void {
    this.menus.at(-1)?.scrollArea?.scrollBy({ top: pixels });
  }

  /** From button to button, in the order of the page, as the Tab key does it. */
  focusNext(step: 1 | -1): void {
    const menu = this.menus.at(-1);
    if (!menu || this.isAsleep) return;
    const items = [...menu.element.querySelectorAll<HTMLElement>(FOCUSABLE)].filter((it) => it.offsetParent !== null);
    if (items.length === 0) return;
    const now = items.findIndex((it) => it === document.activeElement);
    items[(now + step + items.length) % items.length]?.focus();
  }

  /** Lay the HTML exactly over the game picture, whatever the window size. */
  fitTo(canvas: HTMLCanvasElement): void {
    const box = canvas.getBoundingClientRect();
    const scale = box.width / VIEW.width;
    this.root.style.transform = `translate(${box.left}px, ${box.top}px) scale(${scale})`;
  }

  setLargerText(on: boolean): void {
    this.root.classList.toggle('larger-text', on);
  }

  /** Switches off every fade and movement in the menus. */
  setReducedMotion(on: boolean): void {
    this.root.classList.toggle('reduced-motion', on);
  }

  private focusFirst(element: HTMLElement): void {
    const preferred = element.querySelector<HTMLElement>('[data-autofocus]');
    (preferred ?? element.querySelector<HTMLElement>(FOCUSABLE))?.focus({ preventScroll: true });
  }

  private readonly rememberFocus = ({ target }: FocusEvent): void => {
    const menu = this.menus.at(-1);
    if (menu && target instanceof HTMLElement && menu.element.contains(target)) menu.lastFocus = target;
  };

  /** A click on an empty place takes the focus away. The next key brings it back. */
  private returnFocus({ element, lastFocus }: OpenMenu): void {
    if (lastFocus?.isConnected && lastFocus.matches(FOCUSABLE)) lastFocus.focus({ preventScroll: true });
    else this.focusFirst(element);
  }

  private readonly handleClick = (event: MouseEvent): void => {
    const menu = this.menus.at(-1);
    if (!menu) return;
    // A click made with Enter or Space has no "detail". It cannot be a double click.
    const settle = Math.max(menu.settleMs ?? 0, event.detail > 0 ? IGNORE_CLICKS_MS : 0);
    if (performance.now() - menu.openedAt >= settle) return;
    event.preventDefault();
    event.stopPropagation();
  };

  private readonly handleKey = (event: KeyboardEvent): void => {
    const menu = this.menus.at(-1);
    if (!menu || this.isAsleep || event.ctrlKey || event.metaKey || event.altKey) return;
    if (performance.now() - menu.openedAt < (menu.settleMs ?? 0)) {
      // Otherwise, the button would be pressed as soon as the key is let go.
      if (PRESSING_KEYS.has(event.code)) event.preventDefault();
      return;
    }

    // A key held down since before the menu opened must not press its buttons.
    if (event.repeat && PRESSING_KEYS.has(event.code)) {
      event.preventDefault();
      return;
    }

    if (event.code === 'Escape') {
      event.preventDefault();
      if (!event.repeat) menu.onEscape?.();
      return;
    }

    if (!event.repeat && menu.onKey?.(event.code)) {
      event.preventDefault();
      return;
    }

    if (menu.scrollArea && SCROLL_KEYS.has(event.code)) {
      // The browser scrolls whatever has the focus, and it does so smoothly.
      if (!menu.scrollArea.contains(document.activeElement)) {
        menu.scrollArea.focus({ preventScroll: true });
      }
      return;
    }

    const direction = ARROWS[event.code];
    const isFocusLost = !menu.element.contains(document.activeElement);
    if (isFocusLost && (direction || PRESSING_KEYS.has(event.code))) {
      event.preventDefault();
      this.returnFocus(menu);
      return;
    }

    // Left and right turn pages here. Holding them does nothing more.
    if (menu.scrollArea && event.repeat && direction) {
      event.preventDefault();
      return;
    }
    const onSlider = event.target instanceof HTMLInputElement && event.target.type === 'range';
    if (direction && !(onSlider && direction.x !== 0)) {
      // The browser would use up and down to change a slider.
      if (this.moveFocus(menu.element, direction) || onSlider) event.preventDefault();
      return;
    }

    if (event.code === 'Tab') this.keepFocusInside(menu.element, event);
  };

  /** Arrow keys jump to the nearest button in that direction. */
  private moveFocus(menu: HTMLElement, direction: { x: number; y: number }): boolean {
    const items = [...menu.querySelectorAll<HTMLElement>(FOCUSABLE)];
    const current = items.find((item) => item === document.activeElement);
    if (!current) {
      items[0]?.focus();
      return items.length > 0;
    }

    const from = centerOf(current);
    let best: HTMLElement | undefined;
    let bestScore = Infinity;
    for (const item of items) {
      if (item === current) continue;
      const to = centerOf(item);
      const forward = (to.x - from.x) * direction.x + (to.y - from.y) * direction.y;
      const sideways = Math.abs((to.x - from.x) * direction.y) + Math.abs((to.y - from.y) * direction.x);
      if (forward < 1) continue;
      const score = forward + sideways * 2;
      if (score < bestScore) {
        best = item;
        bestScore = score;
      }
    }
    best?.focus();
    return best !== undefined;
  }

  /** Tab must not wander off to things hidden behind the menu. */
  private keepFocusInside(menu: HTMLElement, event: KeyboardEvent): void {
    const items = [...menu.querySelectorAll<HTMLElement>(FOCUSABLE)];
    const first = items[0];
    const last = items.at(-1);
    if (!first || !last) {
      event.preventDefault();
      return;
    }
    const active = document.activeElement;
    const inside = active instanceof HTMLElement && menu.contains(active);
    if (!inside || (!event.shiftKey && active === last)) {
      event.preventDefault();
      first.focus();
    } else if (event.shiftKey && active === first) {
      event.preventDefault();
      last.focus();
    }
  }
}

function centerOf(element: HTMLElement): { x: number; y: number } {
  const box = element.getBoundingClientRect();
  return { x: box.left + box.width / 2, y: box.top + box.height / 2 };
}
