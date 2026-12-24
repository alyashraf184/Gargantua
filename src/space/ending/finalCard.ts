import { FINALE } from '../../data/finale';
import { button, el } from '../../ui/dom';
import { finalePart } from '../bonusPage';
import { openStageMenu, type Stage } from './stage';

/** The card with both halves of the truth. It waits until the player is done. */
export function readFinalCard(stage: Stage): Promise<void> {
  return new Promise((done) => {
    const close = button(
      'Done reading',
      () => {
        stage.app.audio.play('close');
        menu.close();
        done();
      },
      'button button--main',
    );
    close.dataset['autofocus'] = '';
    stage.app.audio.play('open');
    const menu = openStageMenu(
      stage,
      el(
        'section',
        { className: 'screen screen--dim', attributes: { 'aria-label': 'Your last scan' } },
        el(
          'article',
          { className: 'panel final-card' },
          el('p', { className: 'eyebrow', text: 'Your last scan' }),
          el('h2', { className: 'heading', text: FINALE.title }),
          el(
            'div',
            { className: 'finale-parts' },
            finalePart(FINALE.measured),
            finalePart(FINALE.imagined),
          ),
          el('p', { className: 'finale-compare', text: FINALE.compare }),
          el(
            'footer',
            { className: 'final-card__footer' },
            el('p', { className: 'soft', text: FINALE.countNote }),
            close,
          ),
        ),
      ),
    );
  });
}
