import type Phaser from 'phaser';
import type { Services } from '../../services';
import { el } from '../../ui/dom';
import type { MenuHandle, MenuOptions } from '../../ui/uiLayer';
import type { ApproachView } from './approachView';
import type { Director } from './director';
import type { HerShip } from './herShip';
import type { ShipFromBehind } from './shipFromBehind';

/** What all parts of the ending share. */
export interface Stage {
  readonly scene: Phaser.Scene;
  readonly app: Services;
  readonly view: ApproachView;
  readonly ship: ShipFromBehind;
  readonly her: HerShip;
  readonly director: Director;
  /** True with reduced motion: slow fades instead of movement. It can change any time. */
  readonly isStill: boolean;
  /** Remembers something to clean up when the scene ends, however it ends. */
  onEnd(cleanUp: () => void): void;
  pause(): void;
}

/** Puts words on the picture. They fade in, and fade out when you call the result. */
export function showWords(stage: Stage, className: string, ...children: Node[]): () => void {
  const words = el('div', { className: `ending-words ${className}` }, ...children);
  const remove = stage.app.ui.attach(words);
  stage.onEnd(remove);
  return () => {
    words.classList.add('is-leaving');
    void stage.director.wait(1.2).then(remove);
  };
}

/** Opens a menu that belongs to the ending. Esc pauses instead of closing it. */
export function openStageMenu(
  stage: Stage,
  element: HTMLElement,
  onKey?: MenuOptions['onKey'],
): MenuHandle {
  const menu = stage.app.ui.openMenu(element, {
    onEscape: () => stage.pause(),
    ...(onKey && { onKey }),
  });
  stage.onEnd(() => menu.close());
  return menu;
}
