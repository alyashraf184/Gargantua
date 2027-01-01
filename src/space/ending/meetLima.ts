import { shipPortrait } from '../../ui/radioBox';
import { ENDING } from '../../config/tuning';
import { MEETING, QUEST } from '../../data/story';
import { between, ramp } from '../../logic/ease';
import { GoalBar } from '../../ui/goalBar';
import { LimaBox } from '../../ui/limaBox';
import { crossfade } from '../crossfade';
import { say } from './say';
import { YOUR_HEIGHT } from './shipFromBehind';
import type { Stage } from './stage';
import { teaForTwo } from './teaForTwo';

/** Your ship makes room for hers, and for the words below them. */
const TOGETHER = { x: -46, y: 525 };

/** The reason for the whole trip. She thinks that only one afternoon has passed. */
export async function meetLima(stage: Stage): Promise<void> {
  const { app, her, ship } = stage;
  const goal = new GoalBar(app.ui, 'map');
  const box = new LimaBox(app, shipPortrait);
  stage.onEnd(() => {
    goal.destroy();
    box.destroy();
  });
  app.keys.takePress('skip'); // an old press must not swallow the first line
  await move(stage, ENDING.meetSeconds, (share) => {
    her.comeCloser(share);
    ship.stand(TOGETHER.x * share, between(YOUR_HEIGHT, TOGETHER.y, share));
  });
  goal.set({ about: QUEST, text: 'You found her!' });
  for (const line of MEETING) await say(stage, box, line);
  goal.element.classList.add('is-leaving');
  await teaForTwo(stage, () => {
    // While you are inside, both ships go down again, because the rest of the story needs the middle.
    ship.stand(TOGETHER.x, YOUR_HEIGHT);
    her.lower(YOUR_HEIGHT - TOGETHER.y);
  });
}

/** Moves something from 0 to 1. With less motion, the new picture fades in instead. */
async function move({ director, scene, isStill }: Stage, seconds: number, show: (share: number) => void): Promise<void> {
  if (!isStill) return director.playFor(seconds, (passed) => show(ramp(passed, 0, seconds)));
  crossfade(scene, seconds * 0.7, () => show(1));
  return director.wait(seconds);
}
