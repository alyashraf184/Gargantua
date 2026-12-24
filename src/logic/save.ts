import type { Scans } from './progress';
import { parseObject, readText, removeText, writeText, type TextStorage } from './storage';

/**
 * Raise this number whenever the shape of SaveData changes, and teach
 * parseSave() how to read the older versions.
 */
export const SAVE_VERSION = 1;

export const SAVE_KEY = 'gargantua.save';
/** A save we cannot read is moved here instead of being thrown away. */
export const BROKEN_SAVE_KEY = 'gargantua.save.broken';

interface SaveData {
  version: number;
  scans: string[];
  endingSeen: boolean;
}

export type LoadStatus = 'none' | 'ok' | 'broken';

/** Check saved text piece by piece. Returns null if any piece is wrong. */
export function parseSave(text: string): SaveData | null {
  const value = parseObject(text);
  if (!value || value.version !== SAVE_VERSION) return null;
  const { scans, endingSeen } = value;
  if (!Array.isArray(scans) || !scans.every((id) => typeof id === 'string')) return null;
  if (typeof endingSeen !== 'boolean') return null;
  return { version: SAVE_VERSION, scans: [...new Set(scans)], endingSeen };
}

/** The player's progress. Every change is written to the browser right away. */
export class SaveStore {
  /** What we found when the game started. */
  readonly loadStatus: LoadStatus;
  private found: Set<string>;
  private seenEnding: boolean;
  private started: boolean;
  private lastWriteWorked = true;

  constructor(private readonly storage: TextStorage | null) {
    const text = readText(storage, SAVE_KEY);
    const data = text === null ? null : parseSave(text);
    if (text !== null && data === null) {
      writeText(storage, BROKEN_SAVE_KEY, text);
      removeText(storage, SAVE_KEY);
    }
    this.loadStatus = text === null ? 'none' : data ? 'ok' : 'broken';
    this.found = new Set(data?.scans);
    this.seenEnding = data?.endingSeen ?? false;
    this.started = data !== null;
  }

  /** True if there is a game to continue. */
  get exists(): boolean {
    return this.started;
  }

  get scans(): Scans {
    return this.found;
  }

  get endingSeen(): boolean {
    return this.seenEnding;
  }

  /** False if the browser refused to store the last change. */
  get isStoring(): boolean {
    return this.lastWriteWorked;
  }

  startNewGame(): void {
    this.found = new Set();
    this.seenEnding = false;
    this.started = true;
    this.write();
  }

  addScan(id: string): void {
    this.found.add(id);
    this.started = true;
    this.write();
  }

  markEndingSeen(): void {
    this.seenEnding = true;
    this.write();
  }

  erase(): void {
    this.found = new Set();
    this.seenEnding = false;
    this.started = false;
    removeText(this.storage, SAVE_KEY);
  }

  private write(): void {
    const data: SaveData = {
      version: SAVE_VERSION,
      scans: [...this.found],
      endingSeen: this.seenEnding,
    };
    this.lastWriteWorked = writeText(this.storage, SAVE_KEY, JSON.stringify(data));
  }
}
