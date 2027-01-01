import { ENDING } from '../../config/tuning';
import { ramp } from '../../logic/ease';
import { creditWords } from '../../ui/credits';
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
    el('p', { text: 'We imagined the dark, and Lima, and her tea.' }),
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
    back.dataset.autofocus = '';
    openStageMenu(
      stage,
      el(
        'section',
        { className: 'credits', attributes: { 'aria-label': 'Credits' } },
        lettering('GARGANTUA', { className: 'credits__name' }),
        ...creditWords(),
        back,
      ),
    );
  });
}
