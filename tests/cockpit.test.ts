import { describe, expect, it } from 'vitest';
import type { Action } from '../src/input/keys';
import { Cockpit } from '../src/landing/cockpit';
import { PromptGuide, type Prompt } from '../src/landing/promptGuide';
import type { Lander, LanderControls } from '../src/logic/lander';
import { BURN, COAST, still } from './pilots';

const LEAN_LEFT: LanderControls = { turn: -1, thrust: false };

describe('the cockpit', () => {
  const held = new Set<Action>();
  const keys = { isDown: (action: Action) => held.has(action) };
  const press = (...actions: Action[]): void => {
    held.clear();
    for (const action of actions) held.add(action);
  };

  it('turns keys into controls', () => {
    const cockpit = new Cockpit(keys, 1);
    press('left', 'thrust');
    expect(cockpit.steer(still())).toEqual({ turn: -1, thrust: true });
    press('right');
    expect(cockpit.steer(still())).toEqual({ turn: 1, thrust: false });
    press('left', 'right');
    expect(cockpit.steer(still())).toEqual(COAST);
  });

  it('ignores the keys while the autopilot flies, and listens again afterwards', () => {
    const cockpit = new Cockpit(keys, 1);
    // Falling far too fast, so the autopilot brakes. The player holds nothing.
    const falling = still({ vy: -400 });
    press();
    cockpit.changePilot(true);
    expect(cockpit.isAutopilot).toBe(true);
    expect(cockpit.steer(falling).thrust).toBe(true);

    cockpit.changePilot(false);
    expect(cockpit.isAutopilot).toBe(false);
    expect(cockpit.controls).toEqual(COAST);
    expect(cockpit.steer(falling)).toEqual(COAST);
  });
});

describe('the control hints', () => {
  /** Show the guide the same moment for a while, and report its last hint. */
  const watch = (guide: PromptGuide, lander: Lander, controls: LanderControls, seconds = 1): Prompt | null => {
    let hint: Prompt | null = null;
    for (let t = 0; t < seconds; t += 0.1) hint = guide.choose(lander, controls, false, 0.1);
    return hint;
  };
  const newGuide = (): PromptGuide => {
    const guide = new PromptGuide();
    guide.startDescent(1600);
    return guide;
  };

  it('explains the engine first, then leaning, then keeps quiet', () => {
    const guide = newGuide();
    const drifting = still({ vx: 30 });
    expect(watch(guide, drifting, COAST)).toBe('engine');
    expect(watch(guide, drifting, BURN)).toBe('lean');
    expect(watch(guide, drifting, LEAN_LEFT)).toBeNull();
    // What you know, you know: the next descent starts without lessons.
    guide.startDescent(1600);
    expect(watch(guide, drifting, COAST)).toBeNull();
  });

  it('brings the engine hint back when it is really needed', () => {
    const guide = newGuide();
    watch(guide, still(), BURN);
    let hint: Prompt | null = null;
    for (let t = 0; t < 1; t += 0.1) hint = guide.choose(still(), COAST, true, 0.1);
    expect(hint).toBe('engine');
  });

  it('helps with leaning too much near the ground, and with going the wrong way', () => {
    const guide = newGuide();
    watch(guide, still(), BURN);
    expect(watch(guide, still({ height: 120, tilt: -25 }), LEAN_LEFT)).toBe('straighten');
    expect(watch(guide, still({ height: 1700 }), BURN)).toBe('climbing');
  });
});
