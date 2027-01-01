import { describe, expect, it } from 'vitest';
import { RealMouse } from '../src/logic/realMouse';

const at = (screenX: number, screenY: number) => ({ screenX, screenY });

describe('a mouse that only lies there', () => {
  it('does not count as a movement when the game starts below it', () => {
    const mouse = new RealMouse();
    expect(mouse.hasMoved(at(1024, 700))).toBe(false);
    expect(mouse.hasMoved(at(1024, 700))).toBe(false);
  });

  it('counts as soon as a hand moves it, even by a little', () => {
    const mouse = new RealMouse();
    mouse.hasMoved(at(1024, 700));
    expect(mouse.hasMoved(at(1025, 700))).toBe(true);
    expect(mouse.hasMoved(at(1025, 700))).toBe(false);
    expect(mouse.hasMoved(at(1025, 701))).toBe(true);
  });

  it('starts from the beginning after a visit to another window', () => {
    const mouse = new RealMouse();
    mouse.hasMoved(at(10, 10));
    mouse.forget();
    expect(mouse.hasMoved(at(900, 500))).toBe(false);
    expect(mouse.hasMoved(at(905, 500))).toBe(true);
  });
});
