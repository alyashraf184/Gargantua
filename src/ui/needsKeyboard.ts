import { desktopApp } from '../desktopApp';
import '../styles/plainPage.css';
import { button, el } from './dom';

/**
 * Phones and tablets only have a finger ("coarse" pointer). A computer has a mouse or a
 * touchpad ("fine" pointer), even if its screen can be touched as well. A computer
 * without any mouse has neither of them, and that one certainly has a keyboard.
 * The Windows program only runs on computers anyway.
 */
export function needsKeyboard(): boolean {
  const has = (pointer: string): boolean => window.matchMedia(`(any-pointer: ${pointer})`).matches;
  // A tablet with a controller is as good as a computer.
  const hasController = navigator.getGamepads?.().some((pad) => pad?.connected) ?? false;
  return !desktopApp() && has('coarse') && !has('fine') && !hasController;
}

/** Says kindly that a phone cannot steer this game. The game starts if somebody insists. */
export function askForKeyboard(stage: HTMLElement, onGo: () => void): void {
  const signs = ['keydown', 'gamepadconnected'];
  const go = (): void => {
    for (const sign of signs) window.removeEventListener(sign, go);
    page.remove();
    onGo();
  };
  const page = el(
    'section',
    { className: 'plain-page', attributes: { 'aria-label': 'Before you start' } },
    el('h1', { className: 'heading', text: 'Gargantua needs a keyboard or a controller' }),
    el('p', {
      text: 'You fly, jump and scan with buttons, so this adventure works best on a computer. Open this page there, or connect a game controller, and your ship will be waiting for you.',
    }),
    button('Look around anyway', go),
  );
  stage.append(page);
  // A real key press means that there is a keyboard after all.
  for (const sign of signs) window.addEventListener(sign, go);
}
