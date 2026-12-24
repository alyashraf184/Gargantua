// First, so that every other style file can build on it.
import './styles/base.css';
import Phaser from 'phaser';
import { SilentAudio, type GameAudio } from './audio/gameAudio';
import { VIEW } from './config/tuning';
import { Keys } from './input/keys';
import { SaveStore } from './logic/save';
import { SettingsStore } from './logic/settings';
import { browserStorage } from './logic/storage';
import { LandingScene } from './scenes/landingScene';
import { StarMapScene } from './scenes/starMapScene';
import { SurfaceScene } from './scenes/surfaceScene';
import { TitleScene } from './scenes/titleScene';
import { TravelScene } from './scenes/travelScene';
import { provideServices, services } from './services';
import { Curtain } from './ui/curtain';
import { el } from './ui/dom';
import { UiLayer } from './ui/uiLayer';

function pageElement(id: string): HTMLElement {
  const element = document.getElementById(id);
  if (!element) throw new Error(`index.html is missing the "${id}" element.`);
  return element;
}

const ui = new UiLayer(pageElement('ui'));
const curtainElement = el('div', { className: 'curtain' });
pageElement('stage').append(curtainElement);

const storage = browserStorage();
const audio: GameAudio = new SilentAudio();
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
  keys: new Keys(() => ui.isMenuOpen),
  curtain: new Curtain(curtainElement),
  audio,
  save: new SaveStore(storage),
  settings,
});

const unlockAudio = (): void => audio.unlock();
window.addEventListener('keydown', unlockAudio, { once: true, capture: true });
window.addEventListener('pointerdown', unlockAudio, { once: true, capture: true });

const game = new Phaser.Game({
  type: Phaser.WEBGL,
  parent: pageElement('game'),
  backgroundColor: '#07060d',
  banner: false,
  // We listen to the keyboard ourselves, and the mouse only ever clicks HTML.
  input: false,
  audio: { noAudio: true },
  scale: {
    mode: Phaser.Scale.FIT,
    autoCenter: Phaser.Scale.CENTER_BOTH,
    width: VIEW.width,
    height: VIEW.height,
  },
  scene: [TitleScene, StarMapScene, TravelScene, LandingScene, SurfaceScene],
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
