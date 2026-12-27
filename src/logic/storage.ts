/** The three parts of localStorage we use. Tests pass in a fake one. */
export type TextStorage = Pick<Storage, 'getItem' | 'setItem' | 'removeItem'>;

/**
 * localStorage is a small notebook the browser keeps for each website.
 * Some privacy settings forbid it, and then even asking for it is an error.
 */
export function browserStorage(): TextStorage | null {
  try {
    return window.localStorage;
  } catch {
    return null;
  }
}

/** Read text, or null if there is none or reading is not allowed. */
export function readText(storage: TextStorage | null, key: string): string | null {
  try {
    return storage?.getItem(key) ?? null;
  } catch {
    return null;
  }
}

/** Write text. Returns false if the browser refused, for example when full. */
export function writeText(storage: TextStorage | null, key: string, text: string): boolean {
  if (!storage) return false;
  try {
    storage.setItem(key, text);
    return true;
  } catch {
    return false;
  }
}

/** Tries it out with a tiny note, so that we know before the player has something to lose. */
export function canStore(storage: TextStorage | null): boolean {
  const key = 'gargantua.test';
  const works = writeText(storage, key, 'ok');
  removeText(storage, key);
  return works;
}

export function removeText(storage: TextStorage | null, key: string): void {
  try {
    storage?.removeItem(key);
  } catch {
    // Nothing to do: if we may not touch the storage, there is nothing in it.
  }
}

/** Turn saved text back into an object, or null if it is damaged. */
export function parseObject(text: string): Record<string, unknown> | null {
  try {
    const value: unknown = JSON.parse(text);
    const isObject = typeof value === 'object' && value !== null && !Array.isArray(value);
    return isObject ? (value as Record<string, unknown>) : null;
  } catch {
    return null;
  }
}
