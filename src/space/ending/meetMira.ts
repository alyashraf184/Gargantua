import { ENDING } from '../../config/tuning';
import { ALL_NOTES, SONG } from '../../data/song';
import { MEETING, QUEST } from '../../data/story';
import { between, ramp } from '../../logic/ease';
import { MET_MIRA_ID } from '../../logic/save';
import { BREATH, lineSeconds, secondsToNext } from '../../logic/talk';
import { GoalBar } from '../../ui/goalBar';
import { MiraBox } from '../../ui/miraBox';
import { MiraLights } from '../../ui/miraLights';
import { shipPortrait } from '../../ui/radioBox';
import { crossfade } from '../crossfade';
import { YOUR_HEIGHT } from './shipFromBehind';
import type { Stage } from './stage';

/** Your ship makes room for hers, and for the words below them. */
const TOGETHER = { x: -46, y: 525 };
/** At the end, both ships go down again, because the rest of the story needs the middle. */
const DOWN_SECONDS = 1.4;
/** The nine lights stand still for a moment before the story goes on. */
const LOOK_SECONDS = 2.6;

/** The reason for the whole trip. She thinks that only one afternoon has passed. */
export async function meetMira(stage: Stage): Promise<void> {
  const { app, director, her, ship } = stage;
  const goal = new GoalBar(app.ui, 'map');
  const box = new MiraBox(app, shipPortrait);
  const lights = new MiraLights(new Set(), 'ending-lights');
  const removeLights = app.ui.attach(lights.element);
  stage.onEnd(() => {
    goal.destroy();
    box.destroy();
    removeLights();
    app.audio.hush('miras-song');
  });

  app.keys.takePress('skip'); // an old press must not swallow the first line
  await move(stage, ENDING.meetSeconds, (share) => {
    her.comeCloser(share);
    ship.stand(TOGETHER.x * share, between(YOUR_HEIGHT, TOGETHER.y, share));
  });
  goal.set({ about: QUEST, text: 'You found her!' });

  for (const [index, { who, text }] of MEETING.entries()) {
    const isLast = index === MEETING.length - 1;
    box.show(text, who);
    if (isLast) app.audio.play('miras-song', { notes: ALL_NOTES });
    let age = 0;
    await director.play((seconds) => {
      // Somebody who was in a hurry before must not miss this line.
      if (age === 0) app.keys.takePress('skip');
      age += seconds;
      if (app.keys.takePress('skip')) age += secondsToNext([text], age, stage.isStill);
      if (box.type(age) && who === 'mira') app.audio.play('mira-speaks');
      // Nine lights, and all of them together are the thing she promised.
      if (isLast) lights.set(new Set(ALL_NOTES.filter((note) => age >= SONG[note].at)));
      return age >= lineSeconds(text);
    });
    if (isLast) lights.set(new Set(ALL_NOTES));
    box.hide();
    await director.wait(BREATH);
  }

  app.save.finishStep(MET_MIRA_ID);
  await director.wait(LOOK_SECONDS);
  goal.element.classList.add('is-leaving');
  lights.element.classList.add('is-leaving');
  await move(stage, DOWN_SECONDS, (share) => {
    const down = (YOUR_HEIGHT - TOGETHER.y) * share;
    ship.stand(TOGETHER.x, TOGETHER.y + down);
    her.lower(down);
  });
}

/** Moves something from 0 to 1. With less motion, the new picture fades in instead. */
async function move({ director, scene, isStill }: Stage, seconds: number, show: (share: number) => void): Promise<void> {
  if (!isStill) return director.playFor(seconds, (passed) => show(ramp(passed, 0, seconds)));
  crossfade(scene, seconds * 0.7, () => show(1));
  return director.wait(seconds);
}
