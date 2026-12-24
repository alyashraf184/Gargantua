/** E is the scan key. Enter, Space and the mouse work too, so nobody is stuck here. */
const HOLD_KEYS = new Set(['KeyE', 'Enter', 'NumpadEnter', 'Space']);

/** Knows whether the player is holding the scan key, or the mouse button. */
export class HoldInput {
  private readonly held = new Set<string>();

  /** @param isBlocked says when to ignore new presses, for example in a menu. */
  constructor(
    private readonly surface: HTMLElement,
    private readonly isBlocked: () => boolean,
  ) {
    window.addEventListener('keydown', this.press);
    window.addEventListener('keyup', this.release);
    window.addEventListener('blur', this.releaseAll);
    window.addEventListener('pointerup', this.releaseAll);
    surface.addEventListener('pointerdown', this.pressMouse);
  }

  get isHeld(): boolean {
    return this.held.size > 0;
  }

  dispose(): void {
    window.removeEventListener('keydown', this.press);
    window.removeEventListener('keyup', this.release);
    window.removeEventListener('blur', this.releaseAll);
    window.removeEventListener('pointerup', this.releaseAll);
    this.surface.removeEventListener('pointerdown', this.pressMouse);
  }

  private readonly press = (event: KeyboardEvent): void => {
    if (!HOLD_KEYS.has(event.code) || event.ctrlKey || event.metaKey || event.altKey) return;
    // A key that was already down when the scan started has to be let go first.
    if (event.repeat || this.isBlocked()) return;
    event.preventDefault();
    this.held.add(event.code);
  };

  private readonly release = (event: KeyboardEvent): void => {
    this.held.delete(event.code);
  };

  private readonly releaseAll = (): void => {
    this.held.clear();
  };

  private readonly pressMouse = (event: PointerEvent): void => {
    if (event.button !== 0 || this.isBlocked()) return;
    event.preventDefault(); // so a long press does not select the text
    this.held.add('mouse');
  };
}
