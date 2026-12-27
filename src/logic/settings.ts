import { FIRST_SCARF } from '../data/scarves';
import { parseObject, readText, writeText, type TextStorage } from './storage';

const SETTINGS_KEY = 'gargantua.settings';

export interface Settings {
  /** 0 is silent, 1 is full volume. */
  volume: number;
  /** The music, and everything else you hear. Both are parts of the volume above. */
  music: number;
  sounds: number;
  /** Replaces shaking, warping and shimmering with stillness and slow fades. */
  reducedMotion: boolean;
  largerText: boolean;
  /** The ship always flies and lands itself. */
  autoLand: boolean;
  /** Nothing can hurt you: no creatures, no flares, no missions. */
  calmMode: boolean;
  /** The scarf the explorer wears, by its name in data/scarves. */
  scarf: string;
}

/** All settings from 0 to 1. */
export type LevelName = 'volume' | 'music' | 'sounds';

/** All settings that are either on or off. */
export type SwitchName = 'reducedMotion' | 'largerText' | 'autoLand' | 'calmMode';

export const DEFAULT_SETTINGS: Settings = {
  volume: 0.7,
  music: 1,
  sounds: 1,
  reducedMotion: false,
  largerText: false,
  autoLand: false,
  calmMode: false,
  scarf: FIRST_SCARF.id,
};

/** Read each setting on its own, so one damaged value does not lose the rest. */
export function parseSettings(text: string | null, defaults: Settings): Settings {
  const value = (text !== null && parseObject(text)) || {};
  const flag = (name: SwitchName): boolean => {
    const saved = value[name];
    return typeof saved === 'boolean' ? saved : defaults[name];
  };
  const level = (name: LevelName): number => {
    const saved = value[name];
    return typeof saved === 'number' && saved >= 0 && saved <= 1 ? saved : defaults[name];
  };
  return {
    volume: level('volume'),
    music: level('music'),
    sounds: level('sounds'),
    reducedMotion: flag('reducedMotion'),
    largerText: flag('largerText'),
    autoLand: flag('autoLand'),
    calmMode: flag('calmMode'),
    scarf: typeof value['scarf'] === 'string' ? value['scarf'] : defaults.scarf,
  };
}

type Listener = (settings: Readonly<Settings>) => void;

export class SettingsStore {
  private current: Settings;
  private readonly listeners = new Set<Listener>();

  /** @param prefersReducedMotion what the player already chose in their system. */
  constructor(
    private readonly storage: TextStorage | null,
    prefersReducedMotion: boolean,
  ) {
    this.current = parseSettings(readText(storage, SETTINGS_KEY), {
      ...DEFAULT_SETTINGS,
      reducedMotion: prefersReducedMotion,
    });
  }

  get values(): Readonly<Settings> {
    return this.current;
  }

  change(changes: Partial<Settings>): void {
    this.current = { ...this.current, ...changes };
    writeText(this.storage, SETTINGS_KEY, JSON.stringify(this.current));
    for (const listener of this.listeners) listener(this.current);
  }

  /** Calls the listener now and after every change. Returns a way to stop. */
  watch(listener: Listener): () => void {
    this.listeners.add(listener);
    listener(this.current);
    return () => this.listeners.delete(listener);
  }
}
