import { codesOf, hasShapes, REPEATS } from '../logic/pad';
import type { UiLayer } from '../ui/uiLayer';

const ARROWS = new Set(['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown']);
/** The right stick scrolls this many pixels per second. */
const SCROLL_SPEED = 900;

/**
 * Lets a game controller do everything that a keyboard can do. A browser never says
 * "a button was pressed", so we have to ask the controller again and again.
 */
export class Pad {
  /** What is held down, and when it was pressed or repeated the last time. */
  private readonly held = new Map<string, { since: number; repeatedAt: number }>();
  private last = 0;
  private wasInMenu = false;
  /** Whatever is held during a change between menu and game has to be let go first. */
  private ignored = new Set<string>();

  constructor(
    private readonly root: HTMLElement,
    private readonly ui: UiLayer,
  ) {
    requestAnimationFrame(this.ask);
    // Whoever touches the keyboard or the mouse again wants to see those keys.
    const forget = (event: Event): void => {
      if (event.isTrusted) this.root.classList.remove('uses-pad');
    };
    window.addEventListener('keydown', forget, { capture: true });
    window.addEventListener('pointerdown', forget, { capture: true });
  }

  /** A short shake in the hands. @param strength from 0 to 1 */
  rumble(strength: number, seconds = 0.16): void {
    if (!this.root.classList.contains('uses-pad') || strength <= 0) return;
    const pad = this.current();
    const motor = pad?.vibrationActuator as { playEffect?: (kind: string, options: object) => Promise<unknown> } | null | undefined;
    // Not every controller can do that, and it is not important.
    void motor
      ?.playEffect?.('dual-rumble', { duration: seconds * 1000, strongMagnitude: strength * 0.8, weakMagnitude: strength })
      .catch(() => {});
  }

  private current(): Gamepad | undefined {
    return navigator.getGamepads?.().find((pad) => pad?.connected && pad.mapping === 'standard') ?? undefined;
  }

  private readonly ask = (now: number): void => {
    requestAnimationFrame(this.ask);
    const seconds = Math.min(0.1, (now - this.last) / 1000);
    this.last = now;
    const pad = document.hasFocus() ? this.current() : undefined;
    if (!pad) {
      this.letGoOfAll();
      return;
    }
    const isInMenu = this.ui.isMenuOpen;
    const codes = codesOf(pad, isInMenu);
    if (isInMenu !== this.wasInMenu) {
      this.wasInMenu = isInMenu;
      this.letGoOfAll();
      this.ignored = codes;
    }
    for (const code of this.ignored) if (!codes.has(code)) this.ignored.delete(code);
    for (const code of this.ignored) codes.delete(code);

    const scroll = pad.axes[3] ?? 0;
    if (isInMenu && Math.abs(scroll) > 0.2) this.ui.scrollBy(scroll * SCROLL_SPEED * seconds);
    if (codes.size > 0) {
      this.root.classList.add('uses-pad');
      this.root.classList.toggle('pad-has-shapes', hasShapes(pad.id));
    }
    for (const code of [...this.held.keys()]) if (!codes.has(code)) this.lift(code);
    for (const code of codes) this.press(code, now, isInMenu);
  };

  private press(code: string, now: number, isInMenu: boolean): void {
    const known = this.held.get(code);
    if (!known) {
      this.held.set(code, { since: now, repeatedAt: now });
      this.type(code, false, isInMenu);
      return;
    }
    if (!isInMenu || !ARROWS.has(code)) return;
    if (now - known.since < REPEATS.first || now - known.repeatedAt < REPEATS.next) return;
    known.repeatedAt = now;
    this.type(code, true, isInMenu);
  }

  private type(code: string, repeat: boolean, isInMenu: boolean): void {
    const target = document.activeElement ?? document.body;
    if (isInMenu && target instanceof HTMLInputElement && target.type === 'range' && slide(target, code)) return;
    const event = new KeyboardEvent('keydown', { code, key: code, repeat, bubbles: true, cancelable: true });
    const isFree = target.dispatchEvent(event);
    if (!isFree || !isInMenu) return;
    if (code === 'PadNext' || code === 'PadBack') this.ui.focusNext(code === 'PadNext' ? 1 : -1);
    // With a real key, the browser itself would do these two things now.
    if (code === 'Enter' && document.activeElement instanceof HTMLElement) document.activeElement.click();
    if (code === 'ArrowUp' || code === 'ArrowDown') this.ui.scrollBy(code === 'ArrowUp' ? -90 : 90);
  }

  private lift(code: string): void {
    this.held.delete(code);
    (document.activeElement ?? document.body).dispatchEvent(new KeyboardEvent('keyup', { code, key: code, bubbles: true }));
  }

  private letGoOfAll(): void {
    for (const code of [...this.held.keys()]) this.lift(code);
  }
}

/** Moves a slider by one step, as the arrow keys would do. */
function slide(input: HTMLInputElement, code: string): boolean {
  if (code !== 'ArrowLeft' && code !== 'ArrowRight') return false;
  if (code === 'ArrowLeft') input.stepDown();
  else input.stepUp();
  for (const name of ['input', 'change']) input.dispatchEvent(new Event(name, { bubbles: true }));
  return true;
}
