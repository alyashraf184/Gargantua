// First, so that every other style file can build on it.
import './styles/base.css';
import './styles/padCaps.css';
import Phaser from 'phaser';
import { WebAudio } from './audio/webAudio';
import { VIEW } from './config/tuning';
import { desktopApp } from './desktopApp';
import { Keys } from './input/keys';
import { Pad } from './input/pad';
import { SaveStore } from './logic/save';
import { SettingsStore } from './logic/settings';
import { PaceWatch, sharpnessFor } from './logic/sharpness';
import { browserStorage } from './logic/storage';
import { BETWEEN_SCENES } from './scenes/baseScene';
import { EndingScene } from './scenes/endingScene';
import { FlightScene } from './scenes/flightScene';
import { LandingScene } from './scenes/landingScene';
import { OpeningScene } from './scenes/openingScene';
import { StarMapScene } from './scenes/starMapScene';
import { SurfaceScene } from './scenes/surfaceScene';
import { TitleScene } from './scenes/titleScene';
import { TravelScene } from './scenes/travelScene';
import { provideServices, services } from './services';
import { watchForCrashes } from './ui/crashScreen';
import { Curtain } from './ui/curtain';
import { Feel } from './ui/feel';
import { askForKeyboard, needsKeyboard } from './ui/needsKeyboard';
import { canPaint, explainNoPicture } from './ui/noPicture';
import { hideIdleMouse } from './ui/shyMouse';
import { quietRightClick } from './ui/rightClick';
import { UiLayer } from './ui/uiLayer';
import { pictureSize } from './view';

function pageElement(id: string): HTMLElement {
  const element = document.getElementById(id);
  if (!element) throw new Error(`index.html is missing the "${id}" element.`);
  return element;
}

const ui = new UiLayer(pageElement('ui'));

const storage = browserStorage();
const audio = new WebAudio();
const settings = new SettingsStore(
  storage,
  window.matchMedia('(prefers-reduced-motion: reduce)').matches,
);
settings.watch(({ volume, music, sounds, largerText, reducedMotion }) => {
  audio.setVolume(volume);
  audio.setBalance(music, sounds);
  ui.setLargerText(largerText);
  ui.setReducedMotion(reducedMotion);
});

provideServices({
  ui,
  keys: new Keys(() => ui.isMenuOpen || ui.isAsleep),
  curtain: new Curtain(pageElement('stage'), () => settings.values.reducedMotion),
  audio,
  save: new SaveStore(storage),
  settings,
  pad: new Pad(pageElement('ui'), ui),
});

new Feel(pageElement('ui'), audio, () => settings.values.reducedMotion, () => ui.newestSince);

const unlockAudio = (): void => audio.unlock();
window.addEventListener('keydown', unlockAudio, { once: true, capture: true });
window.addEventListener('pointerdown', unlockAudio, { once: true, capture: true });
// Only browsers forbid sound before the first key. In the program, the music starts at once.
if (desktopApp()) unlockAudio();

hideIdleMouse(document.documentElement);
quietRightClick();

if (!canPaint()) explainNoPicture(pageElement('stage'));
else if (needsKeyboard()) askForKeyboard(pageElement('stage'), startGame);
else startGame();

function sharpnessOfScreen(): number {
  const { width, height } = window.screen;
  // Only some browsers tell how much memory there is, so TypeScript does not know this one.
  const { deviceMemory: memory } = navigator as Navigator & { deviceMemory?: number };
  return sharpnessFor({ width, height, dotsPerPixel: window.devicePixelRatio, ...(memory && { memory }) }, VIEW);
}

function startGame(): void {
  const game = new Phaser.Game({
    type: Phaser.WEBGL,
    parent: pageElement('game'),
    backgroundColor: '#07060d',
    banner: false,
    // We listen to the keyboard ourselves, and the mouse only ever clicks HTML.
    input: false,
    audio: { noAudio: true },
    // Phaser would like to smooth the length of the frames. On a slow computer that
    // plays the game at half speed for a while after every return to the window.
    fps: { smoothStep: false },
    render: {
      // Phaser can draw several pictures in one go, but it prepares a separate
      // program for "two at once", "three at once" and so on, and only when it
      // first needs one. That froze the game for a moment in the middle of a walk.
      // We draw so few pictures that one at a time is just as fast.
      maxTextures: 1,
    },
    scale: {
      mode: Phaser.Scale.FIT,
      autoCenter: Phaser.Scale.CENTER_BOTH,
      ...pictureSize(sharpnessOfScreen()),
    },
    scene: [TitleScene, OpeningScene, StarMapScene, TravelScene, FlightScene, LandingScene, SurfaceScene, EndingScene],
  });

  // Only finished pictures count. If something breaks, Phaser tries again and again, but never gets here.
  let finished = 0;
  game.events.on(Phaser.Core.Events.POST_RENDER, () => finished++);
  watchForCrashes(pageElement('stage'), () => finished);
  game.events.once(Phaser.Core.Events.POST_RENDER, () => document.getElementById('loading')?.remove());
  game.events.once(Phaser.Core.Events.READY, () => {
    const fit = (): void => ui.fitTo(game.canvas);
    fit();
    game.scale.on(Phaser.Scale.Events.RESIZE, fit);
    // If the graphics chip stumbles, the picture stands still for a moment. The game then
    // pauses, exactly as if somebody had clicked on another window.
    game.renderer.on(Phaser.Renderer.Events.LOSE_WEBGL, () => game.events.emit(Phaser.Core.Events.BLUR));
  });

  // A computer that cannot keep up with a sharp picture gets a softer one, and a window that
  // was moved to a larger screen gets a sharper one. That can only happen between two scenes,
  // because every scene paints its pictures at the start.
  const pace = new PaceWatch();
  game.events.on(Phaser.Core.Events.POST_STEP, () => pace.add(game.loop.rawDelta / 1000));
  game.events.on(BETWEEN_SCENES, () => {
    const size = pictureSize(pace.isTooSlow ? 1 : sharpnessOfScreen());
    if (size.width !== game.scale.gameSize.width) game.scale.setGameSize(size.width, size.height);
  });

  // Only on the dev server: lets the automatic playtest look inside the game.
  // The finished build does not contain these lines at all.
  if (import.meta.env.DEV) {
    Object.assign(window, { gargantua: { game, services: services() } });
  }
}
