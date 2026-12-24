import '../styles/noPicture.css';
import { el } from './dom';

/** The game is painted by the graphics chip, through a browser part called WebGL. */
export function canPaint(): boolean {
  return document.createElement('canvas').getContext('webgl') !== null;
}

/** Without WebGL there is no game. Then this says so, instead of a black screen. */
export function explainNoPicture(stage: HTMLElement): void {
  stage.replaceChildren(
    el(
      'section',
      { className: 'no-picture', attributes: { role: 'alert' } },
      el('h1', { className: 'heading', text: 'Gargantua cannot draw here' }),
      el('p', {
        text: 'Your browser did not let the game use the graphics chip. Please switch on "hardware acceleration" in the browser settings, or try another browser.',
      }),
    ),
  );
}
