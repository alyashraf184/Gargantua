/**
 * The fingers of the robots that play inside the page, right next to the game.
 * The game cannot tell: the presses go through its normal keyboard code.
 */

/** A key is pressed again only after this many seconds. */
const TAP_SECONDS = 0.25;
/** A tab that was asleep for a moment must not count as one giant step. */
const LONGEST_FRAME = 0.05;

export class Fingers {
  private readonly held = new Set<string>();
  private readonly tapped = new Map<string, number>();

  isHolding(code: string): boolean {
    return this.held.has(code);
  }

  hold(code: string, isHeld: boolean): void {
    if (isHeld === this.held.has(code)) return;
    if (isHeld) this.held.add(code);
    else this.held.delete(code);
    send(isHeld ? 'keydown' : 'keyup', code);
  }

  tap(code: string): void {
    const now = performance.now() / 1000;
    if (now - (this.tapped.get(code) ?? 0) < TAP_SECONDS) return;
    this.tapped.set(code, now);
    send('keydown', code);
    send('keyup', code);
  }

  letGo(): void {
    for (const code of [...this.held]) this.hold(code, false);
  }
}

function send(type: 'keydown' | 'keyup', code: string): void {
  document.body.dispatchEvent(new KeyboardEvent(type, { code, bubbles: true, cancelable: true }));
}

/** True while a window is open or the curtain is closed, so that no key would do anything. */
export const isBusy = (): boolean => {
  const { curtain, ui } = window.gargantua.services;
  return curtain.isBusy || ui.isMenuOpen;
};

/** Every new picture of the game, with the seconds since the one before. */
export async function* frames(): AsyncGenerator<number> {
  const next = (): Promise<number> => new Promise((resolve) => requestAnimationFrame(resolve));
  let before = await next();
  for (;;) {
    const now = await next();
    yield Math.min(LONGEST_FRAME, (now - before) / 1000);
    before = now;
  }
}
