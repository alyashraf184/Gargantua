/**
 * What the buttons of a game controller mean. The game only knows keys, so a controller
 * pretends to be a keyboard: every button stands for one key. This file only decides
 * which one. input/pad.ts asks the real controller.
 */

/** The parts of a browser's Gamepad that we need. */
export interface PadState {
  buttons: readonly { pressed: boolean; value: number }[];
  axes: readonly number[];
}

/** The numbers are the same for every controller that a browser knows. */
const BUTTON = {
  bottom: 0,
  right: 1,
  left: 2,
  top: 3,
  leftShoulder: 4,
  rightShoulder: 5,
  leftTrigger: 6,
  rightTrigger: 7,
  view: 8,
  start: 9,
  padUp: 12,
  padDown: 13,
  padLeft: 14,
  padRight: 15,
} as const;

type ButtonName = keyof typeof BUTTON;

/** Only a real push counts, because old sticks never rest exactly in the middle. */
const PUSHED = { across: 0.36, up: 0.55, trigger: 0.35 };

const WHILE_PLAYING: Readonly<Partial<Record<ButtonName, string>>> = {
  bottom: 'Space',
  rightTrigger: 'Space',
  right: 'KeyE',
  leftTrigger: 'KeyE',
  left: 'KeyF',
  top: 'KeyR',
  view: 'KeyL',
  leftShoulder: 'KeyP',
  rightShoulder: 'Enter',
  start: 'Escape',
  padLeft: 'KeyA',
  padRight: 'KeyD',
  padUp: 'PadUp',
  padDown: 'KeyS',
};

const IN_A_MENU: Readonly<Partial<Record<ButtonName, string>>> = {
  bottom: 'Enter',
  right: 'Escape',
  start: 'Escape',
  view: 'KeyL',
  top: 'KeyR',
  left: 'KeyF',
  rightTrigger: 'Space',
  leftShoulder: 'PadBack',
  rightShoulder: 'PadNext',
  padLeft: 'ArrowLeft',
  padRight: 'ArrowRight',
  padUp: 'ArrowUp',
  padDown: 'ArrowDown',
};

/** The names of all keys that this controller holds down right now. */
export function codesOf({ buttons, axes }: PadState, isInMenu: boolean): Set<string> {
  const held = new Set<string>();
  const meaning = isInMenu ? IN_A_MENU : WHILE_PLAYING;
  for (const [name, code] of Object.entries(meaning) as [ButtonName, string][]) {
    const button = buttons[BUTTON[name]];
    if (button && (button.pressed || button.value > PUSHED.trigger)) held.add(code);
  }
  const [x = 0, y = 0] = axes;
  if (x < -PUSHED.across) held.add(meaning.padLeft!);
  if (x > PUSHED.across) held.add(meaning.padRight!);
  // Walking is mostly to the side. Up and down need a clear decision.
  if (y < -PUSHED.up) held.add(meaning.padUp!);
  if (y > PUSHED.up) held.add(meaning.padDown!);
  return held;
}

/** Keys that repeat while somebody holds them in a menu, in milliseconds. */
export const REPEATS = { first: 380, next: 130 };

/** True for the controllers of a PlayStation. They have shapes instead of letters. */
export const hasShapes = (id: string): boolean => /playstation|dualshock|dualsense|054c/i.test(id);
