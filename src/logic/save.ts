import type { Scans } from './progress';
import { canStore, parseObject, readText, removeText, writeText, type TextStorage } from './storage';

/**
 * Raise this number when an old save can no longer be read as it is, and teach
 * parseSave() how to read the older versions. A new list does not need that: a
 * save without it simply counts as empty there.
 */
export const SAVE_VERSION = 1;

export const SAVE_KEY = 'gargantua.save';
/** A save we cannot read is moved here instead of being thrown away. */
export const BROKEN_SAVE_KEY = 'gargantua.save.broken';

/** Version 1 of the game had this many scans. Whoever found them all has earned the ending. */
const ALL_SCANS_OF_VERSION_1 = 15;

/** The name in the list of steps that says: this player has seen how the story began. */
export const OPENING_ID = 'opening';
/**
 * And this one says: they have found Lima. The ending is older than she is, so seeing it is not enough.
 * She had another name once. Nobody ever sees this one, and changing it would make old saves forget her.
 */
export const MET_LIMA_ID = 'met-mira';

/** Everything we remember as a list of names. Names are only ever added. */
const LISTS = [
  'scans',
  /** Singing stones that are awake. */
  'stones',
  /** Crystal shards that were picked up. */
  'shards',
  /** Steps of missions that are done. */
  'steps',
  /** What was built in the workshop. */
  'upgrades',
] as const;
type ListName = (typeof LISTS)[number];

type SaveData = Record<ListName, string[]> & {
  version: number;
  /** Every new game gets its own name. Empty in saves from before that. */
  game: string;
  endingSeen: boolean;
  /** True if the way to the ending is open, no matter how many scans there are. */
  endingOpen: boolean;
};

export type LoadStatus = 'none' | 'ok' | 'broken';

/** Check saved text piece by piece. Returns null if any piece is wrong. */
export function parseSave(text: string): SaveData | null {
  const value = parseObject(text);
  if (!value || value.version !== SAVE_VERSION || !('scans' in value)) return null;
  const lists = {} as Record<ListName, string[]>;
  for (const name of LISTS) {
    const list = value[name] ?? [];
    if (!isListOfNames(list)) return null;
    lists[name] = [...new Set(list)];
  }
  const { endingSeen } = value;
  if (typeof endingSeen !== 'boolean') return null;
  const { endingOpen = endingSeen || lists.scans.length >= ALL_SCANS_OF_VERSION_1 } = value;
  if (typeof endingOpen !== 'boolean') return null;
  // A strange name is no reason to throw a good save away.
  const game = typeof value.game === 'string' ? value.game : '';
  return { version: SAVE_VERSION, game, ...lists, endingSeen, endingOpen };
}

const isListOfNames = (value: unknown): value is string[] =>
  Array.isArray(value) && value.every((name) => typeof name === 'string');

/** Long enough that two games never get the same one. It is not a secret. */
const newName = (): string => `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;

const emptyLists = (): Record<ListName, Set<string>> => ({
  scans: new Set(),
  stones: new Set(),
  shards: new Set(),
  steps: new Set(),
  upgrades: new Set(),
});

/** The player's progress. Every change is written to the browser right away. */
export class SaveStore {
  /** What we found when the game started. */
  readonly loadStatus: LoadStatus;
  /** Discoveries that nobody has looked at in the logbook yet. Only kept while the game is open. */
  readonly unread = new Set<string>();
  private game = newName();
  private lists = emptyLists();
  private seenEnding = false;
  private openEnding = false;
  private started: boolean;
  private lastWriteWorked: boolean;

  constructor(private readonly storage: TextStorage | null) {
    const text = readText(storage, SAVE_KEY);
    const data = text === null ? null : parseSave(text);
    if (text !== null && data === null && this.putBrokenAside()) removeText(storage, SAVE_KEY);
    this.lastWriteWorked = canStore(storage);
    this.loadStatus = text === null ? 'none' : data ? 'ok' : 'broken';
    this.started = data !== null;
    if (data) {
      this.game = data.game;
      this.merge(data);
    }
  }

  /** True if there is a game to continue. */
  get exists(): boolean {
    return this.started;
  }

  get scans(): Scans {
    return this.lists.scans;
  }

  get endingSeen(): boolean {
    return this.seenEnding;
  }

  get endingOpen(): boolean {
    return this.openEnding;
  }

  /** The names of all stones that sing already. */
  get stones(): ReadonlySet<string> {
    return this.lists.stones;
  }

  get shards(): ReadonlySet<string> {
    return this.lists.shards;
  }

  /** The names of all mission steps that are done. */
  get steps(): ReadonlySet<string> {
    return this.lists.steps;
  }

  /** The names of everything that was built in the workshop. */
  get upgrades(): ReadonlySet<string> {
    return this.lists.upgrades;
  }

  /** False if the browser refused to store the last change, or refuses everything. */
  get isStoring(): boolean {
    return this.lastWriteWorked;
  }

  startNewGame(): void {
    this.forget();
    this.started = true;
    this.write();
  }

  addScan(id: string): void {
    if (!this.scans.has(id)) this.unread.add(id);
    this.remember('scans', id);
  }

  wakeStone(id: string): void {
    this.remember('stones', id);
  }

  addShard(id: string): void {
    this.remember('shards', id);
  }

  finishStep(id: string): void {
    this.remember('steps', id);
  }

  buildUpgrade(id: string): void {
    this.remember('upgrades', id);
  }

  markEndingSeen(): void {
    this.catchUp();
    this.seenEnding = true;
    this.openEnding = true;
    this.write();
  }

  erase(): void {
    this.forget();
    this.started = false;
    if (this.putBrokenAside()) removeText(this.storage, SAVE_KEY);
  }

  /**
   * The game may be open in two tabs. What the other one has done since then is
   * only in the browser, so take it over before writing. Two tabs with the same
   * game share what they find. If the other tab has started a new game, that one
   * counts, and the old game must not come back.
   */
  catchUp(): void {
    const text = readText(this.storage, SAVE_KEY);
    const stored = text === null ? null : parseSave(text);
    if (!stored) return;
    if (stored.game !== this.game) {
      // The other way round: our game is the new one, but it could not be written yet.
      if (this.started && !this.lastWriteWorked) return;
      this.forget();
      this.game = stored.game;
    }
    this.started = true;
    this.merge(stored);
  }

  private remember(list: ListName, id: string): void {
    this.catchUp();
    this.lists[list].add(id);
    this.started = true;
    this.write();
  }

  private forget(): void {
    this.game = newName();
    this.lists = emptyLists();
    this.unread.clear();
    this.seenEnding = false;
    this.openEnding = false;
  }

  /**
   * A save that we cannot read is copied before anything happens to it. Returns
   * false if there is no room for the copy. Then the old text has to stay.
   */
  private putBrokenAside(): boolean {
    const text = readText(this.storage, SAVE_KEY);
    if (text === null || parseSave(text)) return true;
    return writeText(this.storage, BROKEN_SAVE_KEY, text);
  }

  private merge(data: SaveData): void {
    for (const name of LISTS) for (const id of data[name]) this.lists[name].add(id);
    this.seenEnding ||= data.endingSeen;
    this.openEnding ||= data.endingOpen;
  }

  private write(): void {
    const lists = {} as Record<ListName, string[]>;
    for (const name of LISTS) lists[name] = [...this.lists[name]];
    const data: SaveData = {
      version: SAVE_VERSION,
      game: this.game,
      ...lists,
      endingSeen: this.seenEnding,
      endingOpen: this.openEnding,
    };
    this.lastWriteWorked = this.putBrokenAside() && writeText(this.storage, SAVE_KEY, JSON.stringify(data));
  }
}
