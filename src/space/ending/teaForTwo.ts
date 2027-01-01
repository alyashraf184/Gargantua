import { suitWith } from '../../art/astronaut';
import { CABIN } from '../../art/camp/cabin';
import { shipPortrait } from '../../ui/radioBox';
import { ENDING } from '../../config/tuning';
import { CAMPS, keepsakeId } from '../../data/camps';
import { scarfOf } from '../../data/scarves';
import { ALL_NOTES, SONG } from '../../data/song';
import { insideTalk } from '../../data/story';
import { ramp } from '../../logic/ease';
import { MET_LIMA_ID } from '../../logic/save';
import { el } from '../../ui/dom';
import { LimaBox } from '../../ui/limaBox';
import { LimaLights } from '../../ui/limaLights';
import { crossfade } from '../crossfade';
import { CabinView } from './cabinView';
import { say } from './say';
import { showWords, type Stage } from './stage';

/** The way from ship to ship, as one slow fade. */
const DOOR_SECONDS = 1.8;
/** Everybody takes a breath before the first word. */
const BEFORE_TALK = 0.5;
/** You have to sit for a moment before you may get up again. */
const SAVOR_SECONDS = 2;
/** How loud the music still is when you look out of the window. */
const FAR_MUSIC = 0.14;

/**
 * Inside of her ship. There is the rug, the kettle, and the second cushion, as at every one
 * of her camps. Only this time, you are not alone. And you can stay as long as you like.
 *
 * @param moveShips called while nobody can see the two ships
 */
export async function teaForTwo(stage: Stage, moveShips: () => void): Promise<void> {
  const { app, director, scene, view, ship, her } = stage;
  // Nobody can see the ship that they sit in, not even through its own window.
  const showShips = (light: number): void => {
    ship.show(light);
    her.show(light);
  };
  const { audio, save, settings, keys } = app;
  const places = CAMPS.flatMap(({ planetId, keepsake }, index) => (save.steps.has(keepsakeId(planetId)) ? [{ keepsake, index }] : []));
  const suit = suitWith(scarfOf(settings.values.scarf, save.upgrades));
  let cabin!: CabinView;
  crossfade(scene, DOOR_SECONDS, () => {
    view.showWindow(0, CABIN.window);
    moveShips();
    showShips(0);
    cabin = new CabinView(scene, suit, () => stage.isStill);
  });
  const box = new LimaBox(app, shipPortrait);
  const lights = new LimaLights(new Set(), 'ending-lights ending-lights--window');
  const removeLights = app.ui.attach(lights.element);
  let isOver = false;
  stage.onEnd(() => {
    isOver = true;
    box.destroy();
    removeLights();
    audio.hush('limas-song');
  });
  void director.play((seconds) => {
    if (!isOver) cabin.update(seconds);
    return isOver;
  });
  audio.setAmbience('reunion', 2.5);
  audio.setAmbienceLevel(1);
  audio.play('kettle');
  await move(stage, ENDING.enterSeconds, (share) => cabin.walkIn(share), 0.6);
  await director.wait(BEFORE_TALK);

  // Every word counts in here. As soon as you sit, the music may come closer again.
  audio.setHush(true);
  for (const line of insideTalk(places.map(({ keepsake }) => keepsake))) {
    await say(stage, box, line);
    if (line.then === 'gives-back') {
      for (const [i, { keepsake, index }] of places.entries()) {
        cabin.giveBack(keepsake, index);
        audio.play('give-back', { strength: i / (CAMPS.length - 1) });
        await director.wait(ENDING.givesEvery);
      }
      await director.wait(ENDING.givesEvery);
    }
  }
  save.finishStep(MET_LIMA_ID);

  // The cushion next to hers was empty for forty years. Now the whole orchestra joins in.
  audio.setHush(false);
  await move(stage, ENDING.sitSeconds, (share) => cabin.sitDown(share));
  audio.arrive();
  if (settings.values.music === 0) audio.play('limas-song', { notes: ALL_NOTES });
  for (const note of ALL_NOTES) {
    await director.wait(SONG[note].at - (SONG[note - 1]?.at ?? 0));
    cabin.light(note);
    lights.set(new Set(ALL_NOTES.slice(0, note + 1)));
  }
  await sitTogether(stage);

  // And then you look out of the window, both of you.
  lights.element.classList.add('is-leaving');
  audio.setAmbienceLevel(FAR_MUSIC, ENDING.leaveCabinSeconds);
  keys.takePress('skip');
  if (stage.isStill) {
    crossfade(scene, ENDING.leaveCabinSeconds * 0.6, () => {
      view.showWindow(1, CABIN.window);
      showShips(1);
      isOver = true;
      cabin.destroy();
    });
    await director.wait(ENDING.leaveCabinSeconds * 0.7);
    return;
  }
  await director.playFor(ENDING.leaveCabinSeconds, (passed) => {
    const share = ramp(passed, 0, ENDING.leaveCabinSeconds);
    cabin.goThrough(share);
    view.showWindow(share, CABIN.window);
    showShips(ramp(share, 0.84, 1));
  });
  isOver = true;
  cabin.destroy();
}

/** Nobody is in a hurry here. The key only takes you away from the table when you want it. */
async function sitTogether(stage: Stage): Promise<void> {
  const { app, director } = stage;
  let age = 0;
  let hide: (() => void) | undefined;
  const wantsToGo = new Set<'yes'>();
  const click = (): void => void (age > SAVOR_SECONDS && !app.ui.isMenuOpen && wantsToGo.add('yes'));
  window.addEventListener('pointerdown', click);
  stage.onEnd(() => window.removeEventListener('pointerdown', click));
  app.keys.releaseAll();
  await director.play((seconds) => {
    age += seconds;
    if (age > ENDING.teaSeconds) {
      hide ??= showWords(
        stage,
        'ending-words--tea',
        el('p', {}, el('kbd', { text: 'Enter' }), ' Look out of the window'),
        el('p', { className: 'soft', text: 'Or stay. There is enough tea.' }),
      );
    }
    const pressed = (['skip', 'scan', 'jump'] as const).some((action) => app.keys.takePress(action));
    return age > SAVOR_SECONDS && (pressed || wantsToGo.size > 0);
  });
  window.removeEventListener('pointerdown', click);
  hide?.();
}

/** Moves something from 0 to 1. With less motion, it is simply there after a moment. */
async function move({ director, isStill }: Stage, seconds: number, show: (share: number) => void, softness = 1): Promise<void> {
  if (isStill) {
    show(1);
    return director.wait(seconds * 0.5);
  }
  return director.playFor(seconds, (passed) => {
    const share = passed / seconds;
    show(share + (ramp(passed, 0, seconds) - share) * softness);
  });
}
