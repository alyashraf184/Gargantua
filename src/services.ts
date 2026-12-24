import type { Keys } from './input/keys';
import type { Curtain } from './ui/curtain';
import type { UiLayer } from './ui/uiLayer';

/** Helpers that live as long as the game does and that every scene shares. */
export interface Services {
  ui: UiLayer;
  keys: Keys;
  curtain: Curtain;
}

let current: Services | undefined;

export function provideServices(services: Services): void {
  current = services;
}

export function services(): Services {
  if (!current) throw new Error('Services were used before the game started.');
  return current;
}
