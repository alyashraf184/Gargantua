/** Scarves change nothing at all, except how good you look in the wind. */
export type ScarfId = 'scarf-sea' | 'scarf-sun' | 'scarf-coral' | 'scarf-violet';

export interface Scarf {
  id: ScarfId;
  /** One word, such as "Sun". */
  name: string;
  /** In crystal shards. */
  cost: number;
  color: string;
  /** The last two pieces are a little lighter. */
  tip: string;
}

/** The one you already wear when the journey begins. */
export const FIRST_SCARF: Scarf = { id: 'scarf-sea', name: 'Sea', cost: 0, color: '#2fae9f', tip: '#7fe0cf' };

/** They are for the shards that are left when everything useful is built. */
export const SCARVES: readonly Scarf[] = [
  FIRST_SCARF,
  { id: 'scarf-sun', name: 'Sun', cost: 30, color: '#eba52f', tip: '#ffdf8c' },
  { id: 'scarf-coral', name: 'Coral', cost: 30, color: '#d9485f', tip: '#ff9d9c' },
  { id: 'scarf-violet', name: 'Violet', cost: 30, color: '#7d5bd0', tip: '#c2a8ff' },
];

/** The scarf somebody has picked. Only one that they really own counts. */
export function scarfOf(picked: string, owned: ReadonlySet<string>): Scarf {
  return SCARVES.find(({ id, cost }) => id === picked && (cost === 0 || owned.has(id))) ?? FIRST_SCARF;
}
