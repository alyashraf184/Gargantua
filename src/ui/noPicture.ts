import { desktopApp } from '../desktopApp';
import '../styles/plainPage.css';
import { button, el } from './dom';

/** The game is painted by the graphics chip, through a browser part called WebGL. */
export function canPaint(): boolean {
  return document.createElement('canvas').getContext('webgl') !== null;
}

const HELP_IN_BROWSER =
  'Your browser did not let the game use the graphics chip. Please switch on "hardware acceleration" in the browser settings, or try another browser.';
const HELP_IN_PROGRAM =
  'The game could not use the graphics chip of this computer. Please restart the computer and try again. If that does not help, install the newest updates for Windows and for your graphics card.';

/** Without WebGL there is no game. Then this says so, instead of a black screen. */
export function explainNoPicture(stage: HTMLElement): void {
  const desktop = desktopApp();
  stage.replaceChildren(
    el(
      'section',
      { className: 'plain-page', attributes: { role: 'alert' } },
      el('h1', { className: 'heading', text: 'Gargantua cannot draw here' }),
      el('p', { text: desktop ? HELP_IN_PROGRAM : HELP_IN_BROWSER }),
      desktop && button('Quit', () => desktop.quit()),
    ),
  );
}
