import type { Line } from '../../data/story';
import { BREATH, lineSeconds, secondsToNext } from '../../logic/talk';
import type { LimaBox } from '../../ui/limaBox';
import type { Stage } from './stage';

/** Somebody says one line. Enter goes on: first to the end of the words, and then to the next line. */
export async function say(stage: Stage, box: LimaBox, { who, text }: Line): Promise<void> {
  const { app, director } = stage;
  box.show(text, who);
  let age = 0;
  await director.play((seconds) => {
    // Somebody who was in a hurry before must not miss this line.
    if (age === 0) app.keys.takePress('skip');
    age += seconds;
    if (app.keys.takePress('skip')) age += secondsToNext([text], age, stage.isStill);
    if (box.type(age) && who === 'lima') app.audio.play('lima-speaks');
    return age >= lineSeconds(text);
  });
  box.hide();
  await director.wait(BREATH);
}
