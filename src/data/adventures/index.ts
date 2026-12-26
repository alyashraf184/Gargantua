import type { Adventure } from '../adventure';
import { cancri55eAdventure } from './cancri55e';
import { hd189733bAdventure } from './hd189733b';
import { lhs1140bAdventure } from './lhs1140b';
import { lp79118dAdventure } from './lp79118d';
import { trappist1bAdventure } from './trappist1b';
import { trappist1eAdventure } from './trappist1e';
import { trappist1fAdventure } from './trappist1f';
import { trappist1gAdventure } from './trappist1g';
import { trappist1hAdventure } from './trappist1h';

/** The dangerous side of each planet, by the id of the planet. */
const ADVENTURES: Readonly<Record<string, Adventure>> = {
  'trappist-1e': trappist1eAdventure,
  'trappist-1h': trappist1hAdventure,
  'trappist-1g': trappist1gAdventure,
  'trappist-1f': trappist1fAdventure,
  'trappist-1b': trappist1bAdventure,
  '55-cancri-e': cancri55eAdventure,
  'lhs-1140-b': lhs1140bAdventure,
  'lp-791-18-d': lp79118dAdventure,
  'hd-189733-b': hd189733bAdventure,
};

/** Undefined for a planet where nothing can happen to you. */
export const adventureOf = (planetId: string): Adventure | undefined => ADVENTURES[planetId];
