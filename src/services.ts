import type { GameAudio } from './audio/gameAudio';
import type { Keys } from './input/keys';
import type { Pad } from './input/pad';
import type { SaveStore } from './logic/save';
import type { SettingsStore } from './logic/settings';
import type { Curtain } from './ui/curtain';
import type { UiLayer } from './ui/uiLayer';

/** Helpers that live as long as the game does and that every scene shares. */
export interface Services {
  ui: UiLayer;
  keys: Keys;
  curtain: Curtain;
  audio: GameAudio;
  save: SaveStore;
  settings: SettingsStore;
  /** A game controller, if there is one. */
  pad: Pad;
}

let current: Services | undefined;

export function provideServices(services: Services): void {
  current = services;
}

export function services(): Services {
  if (!current) throw new Error('Services were used before the game started.');
  return current;
}
