import type Phaser from 'phaser';
import { DEPTH, type ArtKit } from '../art/kit';
import { desktopApp } from '../desktopApp';
import { VIEW } from '../config/tuning';
import { PhotoLens, type LensWish } from '../logic/photoLens';
import type { Services } from '../services';
import '../styles/photo.css';
import { el } from '../ui/dom';
import { nameForPad } from '../ui/padCaps';
import { captionOf, PHOTO_FRAMES, photoName, printPhoto, savePhoto } from '../ui/photoPrint';
import type { MenuHandle } from '../ui/uiLayer';
import type { CameraRig } from './cameraRig';
import { PHOTO_POSES, type ExplorerView } from './explorerView';

/** Here, these two do something else than usual, also on a controller. */
function zoomKeys(): HTMLElement[] {
  return [['Q', 'LB'], ['E', 'RB']].map(([key, button]) => {
    const cap = el('kbd', { text: key });
    nameForPad(cap, key, { game: button });
    return cap;
  });
}

/** Which way each key moves the camera. */
const MOVES: Readonly<Record<string, Partial<LensWish>>> = {
  ArrowLeft: { x: -1 },
  KeyA: { x: -1 },
  ArrowRight: { x: 1 },
  KeyD: { x: 1 },
  ArrowUp: { y: -1 },
  KeyW: { y: -1 },
  PadUp: { y: -1 },
  ArrowDown: { y: 1 },
  KeyS: { y: 1 },
  KeyE: { zoom: 1 },
  Equal: { zoom: 1 },
  NumpadAdd: { zoom: 1 },
  PadNext: { zoom: 1 },
  KeyQ: { zoom: -1 },
  Minus: { zoom: -1 },
  NumpadSubtract: { zoom: -1 },
  PadBack: { zoom: -1 },
};
/** The finished photo lies on the picture for so long. */
const SHOW_MS = 2600;
/** The hints step aside while you only look. */
const QUIET_MS = 4200;

/**
 * The world stands still, and you walk around with a camera. All boxes are gone, you can
 * pose, and every photo says honestly what is real on it.
 */
export class PhotoMode {
  readonly lens: PhotoLens;
  private readonly held = new Set<string>();
  private readonly menu: MenuHandle;
  private readonly root = document.getElementById('ui')!;
  private readonly frameName = el('b', { text: PHOTO_FRAMES[0] });
  private readonly caption = el('p', { className: 'photo__caption' });
  private readonly hidden: { object: Phaser.GameObjects.GameObject; filter: number }[] = [];
  private readonly wasReal: boolean;
  private pose = 0;
  private frame = 0;
  private quiet = 0;
  private isPrinting = false;

  constructor(
    private readonly app: Services,
    private readonly kit: ArtKit,
    private readonly rig: CameraRig,
    private readonly figure: ExplorerView,
    private readonly onClose: () => void,
  ) {
    const { stage, scene, terrain } = kit;
    this.wasReal = stage.isRealityOn;
    this.lens = new PhotoLens({ x: 1100, y: Math.min(900, terrain.height) });
    rig.lens = this.lens;
    const key = (...names: string[]): HTMLElement[] => names.map((text) => el('kbd', { text }));
    const screen = el(
      'section',
      { className: 'photo', attributes: { 'aria-label': 'Photo mode', tabindex: '0', 'data-autofocus': '' } },
      ...['top-left', 'top-right', 'bottom-left', 'bottom-right'].map((corner) => el('i', { className: `photo__corner photo__corner--${corner}` })),
      this.caption,
      el(
        'p',
        { className: 'photo__keys' },
        el('span', {}, ...key('←', '↑', '↓', '→'), 'move'),
        el('span', {}, ...zoomKeys(), 'zoom'),
        el('span', {}, ...key('Space'), 'pose'),
        el('span', {}, ...key('R'), 'reality'),
        el('span', {}, ...key('F'), this.frameName),
        el('span', { className: 'photo__shoot' }, ...key('Enter'), 'take the picture'),
        el('span', {}, ...key('Esc'), 'back'),
      ),
    );
    this.menu = app.ui.openMenu(screen, { onEscape: () => this.menu.close(), onKey: (code) => this.useKey(code), onGone: () => this.leave() });
    this.root.classList.add('is-photo');
    window.addEventListener('keydown', this.press, { capture: true });
    window.addEventListener('keyup', this.release);
    window.addEventListener('blur', this.releaseAll);
    screen.addEventListener('pointerdown', (event) => screen.setPointerCapture(event.pointerId));
    screen.addEventListener('pointermove', (event) => {
      this.stir();
      if (event.buttons === 0) return;
      const size = screen.getBoundingClientRect().width / VIEW.width;
      this.lens.pan(-event.movementX / size / this.lens.zoom, -event.movementY / size / this.lens.zoom);
    });
    screen.addEventListener('wheel', (event) => this.lens.zoomBy(event.deltaY < 0 ? 1.12 : 1 / 1.12), { passive: true });
    // Arrows and rings that help you to play have no place on a photo.
    for (const object of scene.children.list as (Phaser.GameObjects.GameObject & { depth?: number })[]) {
      if ((object.depth ?? 0) < DEPTH.marks) continue;
      this.hidden.push({ object, filter: object.cameraFilter });
      for (const camera of stage.cameras) object.cameraFilter |= camera.id;
    }
    this.describe();
    this.stir();
    app.audio.play('open');
  }

  /** Call every frame. */
  update(seconds: number): void {
    const wish: LensWish = { x: 0, y: 0, zoom: 0 };
    for (const code of this.held) {
      const { x = 0, y = 0, zoom = 0 } = MOVES[code] ?? {};
      wish.x += x;
      wish.y += y;
      wish.zoom += zoom;
    }
    this.lens.update(wish, seconds);
    this.figure.strike(PHOTO_POSES[this.pose], seconds);
  }

  private readonly press = (event: KeyboardEvent): void => {
    if (!(event.code in MOVES) || event.ctrlKey || event.metaKey) return;
    event.preventDefault();
    this.held.add(event.code);
    this.stir();
  };

  private readonly release = ({ code }: KeyboardEvent): void => void this.held.delete(code);
  private readonly releaseAll = (): void => this.held.clear();

  private useKey(code: string): boolean {
    this.stir();
    const { audio } = this.app;
    switch (code) {
      case 'Space':
        this.pose = (this.pose + 1) % PHOTO_POSES.length;
        audio.play('hop');
        return true;
      case 'KeyR': {
        const { stage } = this.kit;
        stage.toggleReality();
        audio.setRealityView(stage.isRealityOn);
        audio.play(stage.isRealityOn ? 'reality-on' : 'reality-off');
        this.describe();
        return true;
      }
      case 'KeyF':
        this.frame = (this.frame + 1) % PHOTO_FRAMES.length;
        this.describe();
        audio.play('page');
        return true;
      case 'Enter':
      case 'NumpadEnter':
        void this.shoot();
        return true;
      case 'KeyP':
        this.menu.close();
        return true;
      default:
        return code in MOVES;
    }
  }

  private describe(): void {
    const frame = PHOTO_FRAMES[this.frame];
    this.frameName.textContent = frame.toLowerCase();
    this.menu?.element.setAttribute('data-frame', frame.toLowerCase());
    const { name, line } = captionOf(this.kit.planet, this.kit.stage.isRealityOn);
    this.caption.replaceChildren(el('b', { text: name }), line);
  }

  /** Somebody does something, so the hints come back. */
  private stir(): void {
    window.clearTimeout(this.quiet);
    const { element } = this.menu ?? {};
    element?.classList.remove('photo--quiet');
    this.quiet = window.setTimeout(() => this.menu.element.classList.add('photo--quiet'), QUIET_MS);
  }

  private async shoot(): Promise<void> {
    if (this.isPrinting) return;
    this.isPrinting = true;
    const { audio } = this.app;
    const { planet, stage, scene } = this.kit;
    audio.play('shutter');
    this.app.pad.rumble(0.3, 0.06);
    const { element } = this.menu;
    element.classList.remove('photo--shoots');
    void element.offsetWidth;
    element.classList.add('photo--shoots');
    try {
      const shot = await new Promise<HTMLImageElement>((done, fail) => {
        scene.game.renderer.snapshot((image) => (image instanceof HTMLImageElement ? done(image) : fail(new Error('No picture'))));
      });
      const photo = await printPhoto(shot, planet, PHOTO_FRAMES[this.frame], stage.isRealityOn);
      const name = photoName(planet, new Date());
      const isSaved = await savePhoto(photo, name);
      const place = desktopApp() ? 'Saved in Pictures, Gargantua' : 'Saved to your downloads';
      this.showPrint(photo, isSaved ? place : 'Your browser did not want to save it');
    } catch (error) {
      console.warn('The photo did not work out:', error);
    } finally {
      this.isPrinting = false;
    }
  }

  /** The finished photo slides in, like out of an old instant camera. */
  private showPrint(photo: HTMLCanvasElement, words: string): void {
    this.menu.element.querySelector('.photo__print')?.remove();
    const print = el('figure', { className: 'photo__print' }, photo, el('figcaption', { text: words, attributes: { role: 'status' } }));
    this.menu.element.append(print);
    window.setTimeout(() => print.classList.add('photo__print--leaves'), SHOW_MS);
    window.setTimeout(() => print.remove(), SHOW_MS + 600);
  }

  private leave(): void {
    const { stage } = this.kit;
    window.clearTimeout(this.quiet);
    window.removeEventListener('keydown', this.press, { capture: true });
    window.removeEventListener('keyup', this.release);
    window.removeEventListener('blur', this.releaseAll);
    this.root.classList.remove('is-photo');
    for (const { object, filter } of this.hidden) object.cameraFilter = filter;
    this.rig.lens = undefined;
    if (stage.isRealityOn !== this.wasReal) {
      stage.toggleReality();
      this.app.audio.setRealityView(stage.isRealityOn);
    }
    this.app.audio.play('close');
    this.onClose();
  }
}
