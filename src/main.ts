// First, so that every other style file can build on it.
import './styles/base.css';
import Phaser from 'phaser';
import { WebAudio } from './audio/webAudio';
import { VIEW } from './config/tuning';
import { desktopApp } from './desktopApp';
import { Keys } from './input/keys';
import { SaveStore } from './logic/save';
import { SettingsStore } from './logic/settings';
import { browserStorage } from './logic/storage';
import { EndingScene } from './scenes/endingScene';
import { LandingScene } from './scenes/landingScene';
import { StarMapScene } from './scenes/starMapScene';
import { SurfaceScene } from './scenes/surfaceScene';
import { TitleScene } from './scenes/titleScene';
import { TravelScene } from './scenes/travelScene';
import { provideServices, services } from './services';
import { Curtain } from './ui/curtain';
import { canPaint, explainNoPicture } from './ui/noPicture';
import { hideIdleMouse } from './ui/shyMouse';
import { UiLayer } from './ui/uiLayer';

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
settings.watch(({ volume, largerText, reducedMotion }) => {
  audio.setVolume(volume);
  ui.setLargerText(largerText);
  ui.setReducedMotion(reducedMotion);
});

provideServices({
  ui,
  keys: new Keys(() => ui.isMenuOpen || ui.isAsleep),
  curtain: new Curtain(pageElement('stage')),
  audio,
  save: new SaveStore(storage),
  settings,
});

const unlockAudio = (): void => audio.unlock();
window.addEventListener('keydown', unlockAudio, { once: true, capture: true });
window.addEventListener('pointerdown', unlockAudio, { once: true, capture: true });
// Only browsers forbid sound before the first key. In the program, the music starts at once.
if (desktopApp()) unlockAudio();

hideIdleMouse(document.documentElement);

if (canPaint()) startGame();
else explainNoPicture(pageElement('stage'));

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
      width: VIEW.width,
      height: VIEW.height,
    },
    scene: [TitleScene, StarMapScene, TravelScene, LandingScene, SurfaceScene, EndingScene],
  });

  game.events.once(Phaser.Core.Events.READY, () => {
    const fit = (): void => ui.fitTo(game.canvas);
    fit();
    game.scale.on(Phaser.Scale.Events.RESIZE, fit);
  });

  // Only on the dev server: lets the automatic playtest look inside the game.
  // The finished build does not contain these lines at all.
  if (import.meta.env.DEV) {
    Object.assign(window, { gargantua: { game, services: services() } });
  }
}
