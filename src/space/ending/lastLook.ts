import { ENDING, VIEW } from '../../config/tuning';
import { LIMA } from '../../data/story';
import { revealAt } from '../../logic/endingStory';
import { seenPlaceOf } from '../../logic/lens';
import { button, el } from '../../ui/dom';
import { tagBadge } from '../../ui/tag';
import { crossfade } from '../crossfade';
import { NAMED_STARS } from './namedStars';
import { openStageMenu, type Stage } from './stage';
import { WireFunnel } from './wireFunnel';

/** Asks for Reality View one last time, and waits for it. */
export function inviteLastLook(stage: Stage): Promise<void> {
  return new Promise((done) => {
    const look = (): void => {
      menu.close();
      done();
    };
    const press = button('', look, 'button');
    press.append(el('kbd', { text: 'R' }), ' Reality View');
    const menu = openStageMenu(
      stage,
      el(
        'section',
        { className: 'ending-invite', attributes: { 'aria-label': 'One last look' } },
        el('p', { className: 'story', text: 'So what is really here?' }),
        press,
        el('p', { className: 'soft', text: 'One last time.' }),
      ),
      (code) => {
        if (code !== 'KeyR') return false;
        look();
        return true;
      },
    );
  });
}

/**
 * The dark opens. We made it up, and the way it bends the light as well. So
 * the light goes straight again, and every star glides back to where it was
 * all along.
 */
export async function lookThrough(stage: Stage): Promise<void> {
  const { app, director, her, scene, view } = stage;
  const wires = new WireFunnel(scene);
  const labels = starLabels();
  const removeLabels = app.ui.attach(labels.element);
  stage.onEnd(removeLabels);

  app.audio.play('reality-on');
  // The orchestra starts to rise, still thin and far away. It opens up at the
  // very moment the wires go, further down.
  app.audio.setAmbience('finale', 4);
  app.audio.setRealityView(true);

  const end = revealAt(ENDING.revealSeconds);
  let hasFaded = false;
  await director.playFor(ENDING.revealSeconds, (passed) => {
    const state = revealAt(passed);
    labels.fade(state.labels);
    if (hasFaded) return;
    if (stage.isStill) {
      // No gliding: one slow fade to the picture at the end of it.
      hasFaded = true;
      labels.place(0);
      crossfade(scene, Math.max(1, (ENDING.revealSeconds - passed) * 0.7), () => {
        view.showReveal(end);
        wires.show(1);
        her.showLines(1);
      });
      return;
    }
    view.showReveal(state);
    wires.show(state.wire);
    her.showLines(state.wire);
    labels.place(state.bend);
  });

  await director.wait(ENDING.holdSeconds);

  // The wires go. The stars stay, and now the whole orchestra is there. If the
  // player took a break on the way, it waits no longer and jumps to this moment.
  app.audio.setRealityView(false);
  app.audio.arrive();
  await director.playFor(2.5, (passed) => {
    wires.show(1 - passed / 2.5);
    her.fadeLines(1 - passed / 2.5);
    labels.fade(1 - passed / 2.5);
  });
  removeLabels();
}

/** The names of the real stars. They stick to their stars as those glide. */
function starLabels(): {
  element: HTMLElement;
  place(bend: number): void;
  fade(strength: number): void;
} {
  const middle = { x: VIEW.width / 2, y: VIEW.height / 2 };
  const labels = NAMED_STARS.map((star) => {
    const label = el(
      'div',
      { className: `star-label star-label--${star.labelSide}` },
      tagBadge('measured'),
      el('strong', { text: star.name }),
      el('span', { text: star.about }),
    );
    return { star, label };
  });
  const note = el('p', {
    className: 'star-labels__note',
    text: 'Real stars. Only their places in this picture are ours.',
  });
  const her = el('div', { className: 'her-label' }, tagBadge('imagined'), el('strong', { text: LIMA }));
  const element = el('div', { className: 'star-labels' }, ...labels.map(({ label }) => label), her, note);

  return {
    element,
    place: (bend) => {
      const ringRadius = ENDING.endDarkRadius * ENDING.ringRatio * bend;
      for (const { star, label } of labels) {
        const { x, y } = seenPlaceOf(star, middle, ringRadius);
        label.style.transform = `translate(${x}px, ${y}px)`;
      }
    },
    fade: (strength) => {
      element.style.opacity = String(strength);
    },
  };
}
