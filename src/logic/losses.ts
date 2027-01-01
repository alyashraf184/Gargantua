import { adventureOf } from '../data/adventures';
import { keepsakesIn } from '../data/camps';
import type { Planet } from '../data/types';
import { shardsLeft } from './adventure/purse';
import { isMissionDone } from './adventure/saved';
import { countAllFound, countAllTargets } from './progress';
import type { SaveStore } from './save';
import { countAwake } from './stones';

type Progress = Pick<SaveStore, 'scans' | 'stones' | 'shards' | 'steps' | 'upgrades' | 'endingOpen'>;

const count = (amount: number, one: string, many: string): string | false =>
  amount > 0 && `${amount} ${amount === 1 ? one : many}`;

/** "a", "a and b", or "a, b and c". */
function listOf(words: readonly string[]): string {
  const last = words.at(-1) ?? '';
  return words.length < 2 ? last : `${words.slice(0, -1).join(', ')} and ${last}`;
}

/** Everything that is gone when the save is erased, so that nobody is surprised afterwards. */
export function warningBeforeErasing(planets: readonly Planet[], save: Progress): string {
  const found = countAllFound(planets, save.scans);
  const missions = planets.filter((planet) => {
    const adventure = adventureOf(planet.id);
    return adventure && isMissionDone(planet, adventure, save.steps);
  });
  const stones = planets.reduce((sum, planet) => sum + countAwake(planet, save.stones), 0);
  const losses = [
    found > 0 && `${found} of ${countAllTargets(planets)} discoveries`,
    count(shardsLeft(planets, save), 'shard', 'shards'),
    count(missions.length, 'finished mission', 'finished missions'),
    count(save.upgrades.size, 'upgrade', 'upgrades'),
    count(stones, 'singing stone', 'singing stones'),
    // Lima will never forgive anybody who loses her hat.
    count(keepsakesIn(save.steps).length, 'thing that belongs to Lima', 'things that belong to Lima'),
    save.endingOpen && 'the way to the ending',
  ].filter((loss) => loss !== false);

  if (losses.length === 0) return 'Your logbook is still empty, so there is not much to lose.';
  return `You will lose ${listOf(losses)}. There is no way back.`;
}
