import { parseObject, readText, writeText, type TextStorage } from './storage';

export const SETTINGS_KEY = 'gargantua.settings';

export interface Settings {
  /** 0 is silent, 1 is full volume. */
  volume: number;
  /** Replaces shaking, warping and shimmering with stillness and slow fades. */
  reducedMotion: boolean;
  largerText: boolean;
  /** The ship always lands itself. */
  autoLand: boolean;
}

export const DEFAULT_SETTINGS: Settings = {
  volume: 0.7,
  reducedMotion: false,
  largerText: false,
  autoLand: false,
};

/** Read each setting on its own, so one damaged value does not lose the rest. */
export function parseSettings(text: string | null, defaults: Settings): Settings {
  const value = (text !== null && parseObject(text)) || {};
  const flag = (name: 'reducedMotion' | 'largerText' | 'autoLand'): boolean => {
    const saved = value[name];
    return typeof saved === 'boolean' ? saved : defaults[name];
  };
  const { volume } = value;
  const volumeIsFine = typeof volume === 'number' && volume >= 0 && volume <= 1;
  return {
    volume: volumeIsFine ? volume : defaults.volume,
    reducedMotion: flag('reducedMotion'),
    largerText: flag('largerText'),
    autoLand: flag('autoLand'),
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
