import { afterEach, describe, expect, it, vi } from 'vitest';
import { Keys } from '../src/input/keys';

/** A window that only knows keys, because these tests run without a browser. */
function keyboard(isBlocked: () => boolean = () => false) {
  const listeners = new Map<string, (event: unknown) => void>();
  vi.stubGlobal('window', {
    addEventListener: (kind: string, listener: (event: unknown) => void) => listeners.set(kind, listener),
  });
  const keys = new Keys(isBlocked);
  const send = (kind: 'keydown' | 'keyup') => (code: string): boolean => {
    let isPrevented = false;
    listeners.get(kind)?.({ code, repeat: false, preventDefault: () => (isPrevented = true) });
    return isPrevented;
  };
  return { keys, down: send('keydown'), up: send('keyup') };
}

afterEach(() => vi.unstubAllGlobals());

describe('the keys', () => {
  it('go where the last pressed key points, and back when it is let go', () => {
    const { keys, down, up } = keyboard();
    expect(keys.steer('left', 'right')).toBe(0);
    down('KeyA');
    expect(keys.steer('left', 'right')).toBe(-1);
    down('KeyD');
    expect(keys.steer('left', 'right')).toBe(1);
    up('KeyD');
    expect(keys.steer('left', 'right')).toBe(-1);
    up('KeyA');
    expect(keys.steer('left', 'right')).toBe(0);
  });

  it('count a press only once', () => {
    const { keys, down } = keyboard();
    down('KeyF');
    expect(keys.takePress('pulse')).toBe(true);
    expect(keys.takePress('pulse')).toBe(false);
  });

  it('keep the page from scrolling, but leave keys alone that the game does not use', () => {
    const { down } = keyboard();
    expect(down('Space')).toBe(true);
    expect(down('KeyZ')).toBe(false);
  });
});
