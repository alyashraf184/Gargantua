import Phaser from 'phaser';
import { VIEW } from './config/tuning';
import { Keys } from './input/keys';
import { LandingScene } from './scenes/landingScene';
import { StarMapScene } from './scenes/starMapScene';
import { SurfaceScene } from './scenes/surfaceScene';
import { TitleScene } from './scenes/titleScene';
import { TravelScene } from './scenes/travelScene';
import { provideServices } from './services';
import './style.css';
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

provideServices({
  ui,
  keys: new Keys(() => ui.isMenuOpen),
  curtain: new Curtain(curtainElement),
});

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
