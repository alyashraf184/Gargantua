/** What the workshop on the star map can build. */
export type UpgradeId =
  | 'jetpack'
  | 'heat-shield'
  | 'air-tank'
  | 'strong-pulse'
  | 'battery'
  | 'extra-heart'
  | 'another-heart'
  | 'ship-armor';

export interface Upgrade {
  id: UpgradeId;
  name: string;
  /** In crystal shards. */
  cost: number;
  /** What it does, in one or two short sentences. */
  text: string;
  /** This one has to be built first. */
  after?: UpgradeId;
}

/**
 * In the order in which the workshop shows them. All planets together have more
 * than enough shards for everything, so no choice is ever a wrong one.
 */
export const UPGRADES: readonly Upgrade[] = [
  {
    id: 'jetpack',
    name: 'Jetpack',
    cost: 25,
    text: 'Press jump again in the air, and hold it. Small flames, big smile.',
  },
  {
    id: 'heat-shield',
    name: 'Heat shield',
    cost: 30,
    text: 'Keeps you cool for twice as long. Lava worlds are closed without it.',
  },
  {
    id: 'air-tank',
    name: 'Bigger air tank',
    cost: 20,
    text: 'More air for long dives, and more time to look at the fish that glow.',
  },
  {
    id: 'strong-pulse',
    name: 'Stronger pulse',
    cost: 30,
    text: 'It reaches farther, and creatures stay dizzy for longer.',
  },
  {
    id: 'battery',
    name: 'Bigger battery',
    cost: 25,
    text: 'Half as much energy on top, for pulses, flames and Reality View.',
  },
  {
    id: 'extra-heart',
    name: 'Extra heart',
    cost: 20,
    text: 'One more heart for your suit.',
  },
  {
    id: 'another-heart',
    name: 'Another heart',
    cost: 30,
    text: 'And one more. It is a very loving suit.',
    after: 'extra-heart',
  },
  {
    id: 'ship-armor',
    name: 'Thicker hull',
    cost: 25,
    text: 'Two more plates for the ship, against all the bumps on the way.',
  },
];

export function upgradeById(id: UpgradeId): Upgrade {
  const upgrade = UPGRADES.find((it) => it.id === id);
  if (!upgrade) throw new Error(`There is no upgrade called ${id}.`);
  return upgrade;
}
