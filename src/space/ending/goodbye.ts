import { ENDING } from '../../config/tuning';
import { ramp } from '../../logic/ease';
import { button, el } from '../../ui/dom';
import { lettering } from '../../ui/lettering';
import { openStageMenu, showWords, type Stage } from './stage';

/** One short line, in two halves. From here on, the ending counts as seen. */
export async function sayClosingLine(stage: Stage): Promise<void> {
  const { app, director } = stage;
  app.save.markEndingSeen();
  const secondHalf = el('p', { className: 'is-waiting', text: 'The stars were always real.' });
  const hide = showWords(
    stage,
    'ending-words--closing',
    el('p', { text: 'We imagined the dark, and Mira, and her tea.' }),
    secondHalf,
  );
  await director.wait(ENDING.closingPauseSeconds);
  secondHalf.classList.remove('is-waiting');
  await director.wait(ENDING.closingSeconds);
  hide();
  await director.wait(1.4);
}

/** The credits stay until the player is ready to go back. */
export function rollCredits(stage: Stage): Promise<void> {
  const { director, ship } = stage;
  // You know that she is made up. She may fly with you anyway.
  void director.playFor(ENDING.leaveSeconds, (passed) => {
    const share = stage.isStill ? 0 : ramp(passed, 0, ENDING.leaveSeconds);
    ship.leaveTogether(share, ramp(passed, 0, 3));
  });
  return new Promise((done) => {
    const leave = (): void => {
      stage.app.audio.play('close');
      done();
    };
    const back = button('Back to the star map', leave, 'button button--main');
    openStageMenu(
      stage,
      el(
        'section',
        { className: 'credits', attributes: { 'aria-label': 'Credits' } },
        lettering('GARGANTUA', { className: 'credits__name' }),
        el('p', { text: 'Made with Phaser, Vite and TypeScript.' }),
        el('p', { text: 'Every picture, every sound and every note of the music is made by code.' }),
        el('p', {
          text: 'The real numbers come from the NASA Exoplanet Archive and from the papers listed in your logbook.',
        }),
        el('p', { className: 'credits__thanks', text: 'Thank you for looking so closely.' }),
        back,
      ),
    );
  });
}
