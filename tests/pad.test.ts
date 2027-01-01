import { describe, expect, it } from 'vitest';
import { codesOf, hasShapes, type PadState } from '../src/logic/pad';

/** A controller with these buttons pressed and the left stick pushed this way. */
const pad = (pressed: readonly number[], x = 0, y = 0): PadState => ({
  buttons: Array.from({ length: 17 }, (_, i) => ({ pressed: pressed.includes(i), value: pressed.includes(i) ? 1 : 0 })),
  axes: [x, y, 0, 0],
});
const held = (state: PadState, isInMenu = false): string[] => [...codesOf(state, isInMenu)].sort();

describe('a game controller', () => {
  it('can do everything that a keyboard can do while playing', () => {
    expect(held(pad([0]))).toEqual(['Space']);
    expect(held(pad([1]))).toEqual(['KeyE']);
    expect(held(pad([2]))).toEqual(['KeyF']);
    expect(held(pad([3]))).toEqual(['KeyR']);
    expect(held(pad([4]))).toEqual(['KeyP']);
    expect(held(pad([5]))).toEqual(['Enter']);
    expect(held(pad([8]))).toEqual(['KeyL']);
    expect(held(pad([9]))).toEqual(['Escape']);
  });

  it('walks with the stick and with the cross', () => {
    expect(held(pad([], 1))).toEqual(['KeyD']);
    expect(held(pad([], -1))).toEqual(['KeyA']);
    expect(held(pad([14]))).toEqual(['KeyA']);
    expect(held(pad([15]))).toEqual(['KeyD']);
  });

  it('never jumps because somebody pushes the stick up', () => {
    expect(held(pad([], 0, -1))).toEqual(['PadUp']);
    expect(held(pad([], 0.9, -0.4))).toEqual(['KeyD']);
  });

  it('ignores an old stick that does not rest exactly in the middle', () => {
    expect(held(pad([], 0.2, -0.3))).toEqual([]);
  });

  it('moves through menus with arrows, and says yes and no', () => {
    expect(held(pad([0]), true)).toEqual(['Enter']);
    expect(held(pad([1]), true)).toEqual(['Escape']);
    expect(held(pad([], 1, 0), true)).toEqual(['ArrowRight']);
    expect(held(pad([12]), true)).toEqual(['ArrowUp']);
    expect(held(pad([5]), true)).toEqual(['PadNext']);
  });

  it('does not complain about a strange controller with few buttons', () => {
    expect(held({ buttons: [{ pressed: true, value: 1 }], axes: [] })).toEqual(['Space']);
  });

  it('knows which ones have shapes instead of letters', () => {
    expect(hasShapes('DualSense Wireless Controller (STANDARD GAMEPAD Vendor: 054c Product: 0ce6)')).toBe(true);
    expect(hasShapes('Xbox 360 Controller (XInput STANDARD GAMEPAD)')).toBe(false);
  });
});
