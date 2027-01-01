/** Things the player can do. The game asks about these, never about real keys. */
export type Action =
  | 'left'
  | 'right'
  | 'jump'
  | 'thrust'
  | 'down'
  | 'scan'
  | 'logbook'
  | 'reality'
  | 'pulse'
  | 'skip'
  | 'photo'
  | 'pause';

/**
 * Which key does what. The names are key positions on the keyboard, so the
 * WASD cluster stays in the same place on every keyboard layout.
 */
const BINDINGS: Readonly<Record<string, readonly Action[]>> = {
  KeyA: ['left'],
  ArrowLeft: ['left'],
  KeyD: ['right'],
  ArrowRight: ['right'],
  Space: ['jump', 'thrust'],
  KeyW: ['jump', 'thrust'],
  ArrowUp: ['jump', 'thrust'],
  KeyS: ['down'],
  ArrowDown: ['down'],
  KeyE: ['scan'],
  KeyL: ['logbook'],
  KeyR: ['reality'],
  KeyF: ['pulse'],
  KeyQ: ['pulse'],
  Enter: ['skip'],
  NumpadEnter: ['skip'],
  Escape: ['pause'],
  KeyP: ['photo'],
  // The stick of a controller. Up flies up, but it never jumps by accident. See logic/pad.ts.
  PadUp: ['thrust'],
};

/** What you hold down for as long as you want it. */
const STEERING: ReadonlySet<Action> = new Set(['left', 'right', 'thrust', 'down']);

/** Remembers which game keys are down, and which were pressed a moment ago. */
export class Keys {
  private readonly held = new Set<string>();
  private readonly fresh = new Set<Action>();

  /** @param isBlocked says when to ignore new presses, for example in a menu. */
  constructor(private readonly isBlocked: () => boolean) {
    window.addEventListener('keydown', this.handleDown);
    window.addEventListener('keyup', this.handleUp);
    // If the player clicks away while walking, "key up" never reaches us.
    window.addEventListener('blur', () => this.releaseAll());
  }

  isDown(action: Action): boolean {
    for (const code of this.held) {
      if (BINDINGS[code]?.includes(action)) return true;
    }
    return false;
  }

  /** Where the keys want to go. If both are held, the one that was pressed last wins. */
  steer(less: Action, more: Action): -1 | 0 | 1 {
    let way: -1 | 0 | 1 = 0;
    for (const code of this.held) {
      if (BINDINGS[code]?.includes(less)) way = -1;
      if (BINDINGS[code]?.includes(more)) way = 1;
    }
    return way;
  }

  /** True while no game key is held. */
  get isIdle(): boolean {
    return this.held.size === 0;
  }

  /** True once per press. Asking again returns false until the next press. */
  takePress(action: Action): boolean {
    return this.fresh.delete(action);
  }

  /** As if somebody had just pressed a key for it. A window may have used the real one. */
  press(action: Action): void {
    this.fresh.add(action);
  }

  releaseAll(): void {
    this.held.clear();
    this.fresh.clear();
  }

  private readonly handleDown = (event: KeyboardEvent): void => {
    // Tab would move the keyboard to the buttons in the corner, or out of the game.
    // All of them have a key of their own, and every window can be used with Tab.
    if (event.code === 'Tab' && !event.defaultPrevented && !this.isBlocked()) event.preventDefault();
    const actions = BINDINGS[event.code];
    // Leave browser shortcuts such as Ctrl+R alone.
    if (!actions || event.ctrlKey || event.metaKey || event.altKey) return;
    if (event.defaultPrevented || this.isBlocked()) return;

    event.preventDefault(); // stops Space and the arrows from scrolling the page
    // A key that was held all through a menu goes on steering when the menu is
    // gone. It does not count as a new press.
    if (event.repeat) {
      if (actions.some((action) => STEERING.has(action))) this.held.add(event.code);
      return;
    }
    this.held.add(event.code);
    for (const action of actions) this.fresh.add(action);
  };

  private readonly handleUp = (event: KeyboardEvent): void => {
    this.held.delete(event.code);
  };
}
