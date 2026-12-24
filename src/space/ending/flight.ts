import { ENDING } from '../../config/tuning';
import {
  flightShare,
  steerRoomAt,
  Steering,
  stillPictureAt,
  stillPictureSeconds,
} from '../../logic/approach';
import { between, ramp } from '../../logic/ease';
import { captionAt } from '../../logic/endingStory';
import { el } from '../../ui/dom';
import { crossfade } from '../crossfade';
import { DriftingMotes } from './driftingMotes';
import { showWords, type Stage } from './stage';

/** The calm flight toward the dark. It cannot go wrong. */
export async function fly(stage: Stage): Promise<void> {
  const { app, director } = stage;
  const tellStory = followStory(stage);
  const { steer, showPicture } = twoWaysToFly(stage);
  /** With reduced motion: the still picture that is on the screen now. */
  let picture: number | undefined;
  let before = 0;
  let lastSound = -1;

  await director.playFor(ENDING.flightSeconds, (seconds) => {
    // Reduced motion can be switched on in the pause menu, so ask every time.
    if (stage.isStill) {
      const next = stillPictureAt(seconds);
      if (next !== picture) showPicture(next);
      picture = next;
    } else {
      picture = undefined;
      steer(seconds, seconds - before);
    }
    before = seconds;

    tellStory(seconds);
    // The farewell of the cello needs to be heard, so only the very last part of
    // the way is quiet. Once per second is enough.
    if (Math.floor(seconds) !== lastSound) {
      lastSound = Math.floor(seconds);
      const { flightSeconds, hushSeconds } = ENDING;
      const quiet = ramp(seconds, flightSeconds - hushSeconds, flightSeconds);
      app.audio.setAmbienceLevel(between(1, ENDING.quietLevel, quiet), 1.5);
    }
  });
}

function twoWaysToFly({ scene, app, view, ship, onEnd }: Stage): {
  /** Normal flight: steer a little, and watch the light bend. */
  steer(seconds: number, passed: number): void;
  /** Reduced motion: the same flight as a few still pictures with slow fades. */
  showPicture(index: number): void;
} {
  const { keys } = app;
  const steering = new Steering();
  const motes = new DriftingMotes(scene);
  onEnd(() => motes.dispose());

  return {
    steer: (seconds, passed) => {
      const wish = {
        x: Number(keys.isDown('right')) - Number(keys.isDown('left')),
        y: Number(keys.isDown('down')) - Number(keys.isDown('thrust')),
      };
      steering.update(wish, steerRoomAt(seconds), passed);
      view.showFlight(seconds, steering.offset);
      ship.follow(steering.offset, Math.sin(seconds * 0.8), passed);
      const share = flightShare(seconds);
      const progress = share - flightShare(seconds - passed);
      motes.update(view.field.lens, progress, 1 - ramp(share, 0.3, 0.65));
    },
    showPicture: (index) => {
      const middle = { x: 0, y: 0 };
      crossfade(scene, ENDING.stillFadeSeconds, () => {
        motes.hide();
        ship.follow(middle, 0, 1);
        view.showFlight(stillPictureSeconds(index), middle);
      });
    },
  };
}

/** Shows the quiet lines at the bottom of the screen, one at a time. */
function followStory(stage: Stage): (seconds: number) => void {
  const hint = stage.isStill
    ? [el('p', { text: 'Sit back. The view changes slowly, all by itself.' })]
    : [
        el('p', { text: 'Steer gently with the arrow keys or WASD.' }),
        el('p', { className: 'soft', text: 'There is nothing to crash into, and you cannot fall in.' }),
      ];
  let hide: (() => void) | undefined = showWords(stage, 'ending-words--low', ...hint);
  let current: string | undefined = 'hint';

  return (seconds) => {
    const text = seconds < 7.5 ? 'hint' : captionAt(seconds)?.text;
    if (text === current) return;
    current = text;
    hide?.();
    hide = text === undefined ? undefined : showWords(stage, 'ending-words--low', el('p', { text }));
  };
}
