import type { Planet } from '../data/types';
import { clockText } from '../logic/format';
import { countFound, type Scans } from '../logic/progress';
import type { Medal } from '../logic/adventure/medals';
import { pebbles } from '../ui/agate';
import { button, el } from '../ui/dom';
import { medalRow } from '../ui/medals';
import { shardIcon } from '../ui/shardIcon';

/** Everything the map tells you before an adventure. */
export interface PlanetAdventure {
  mission: string;
  isMissionDone: boolean;
  /** What is new on this planet, and how hard it is, from 1 to 5. */
  news: string;
  difficulty: number;
  /** Who and what is waiting there. */
  dangers: readonly string[];
  /** Shards for the mission. */
  reward: number;
  /** All shards that lie around there, with the ones on the way. */
  shards: { found: number; total: number };
  medals: ReadonlySet<Medal>;
  swift: number;
  best: number | undefined;
  /** Why nobody can go there yet, and the way to the workshop. */
  closed?: { why: string; onWorkshop: () => void };
}

const HARDEST = 5;

function difficulty(level: number): HTMLElement {
  return el(
    'p',
    { className: 'briefing__level', attributes: { role: 'img', 'aria-label': `Difficulty ${level} of ${HARDEST}` } },
    el('span', { text: 'Difficulty' }),
    ...Array.from({ length: HARDEST }, (_, index) =>
      el('span', { className: index < level ? 'briefing__pip briefing__pip--on' : 'briefing__pip' }),
    ),
  );
}

/** One line of the small table: a picture, a number and what it counts. */
function count(sign: Node, found: number, total: number, words: string): HTMLElement[] {
  return [
    el('dt', { className: 'briefing__sign' }, sign, el('span', { className: 'hidden-text', text: words })),
    el('dd', { className: 'briefing__number', text: `${found} of ${total}` }),
    el('dd', { className: 'briefing__words', text: words }),
  ];
}

export interface BriefingActions {
  /** Show the details, or only the most important line. */
  onMore(): void;
  onTravel(): void;
  /** Play a finished mission again. */
  onAgain(): void;
}

/**
 * The strip at the bottom of the map. It says where you are going and what you will do
 * there. Everything else waits behind "More".
 */
export function briefing(
  planet: Planet,
  scans: Scans,
  it: PlanetAdventure,
  isOpen: boolean,
  actions: BriefingActions,
): HTMLElement {
  const { closed, shards } = it;
  const travel = closed
    ? button('Workshop', closed.onWorkshop, 'button button--main')
    : button('Travel', () => actions.onTravel(), 'button button--main');
  if (!closed) travel.setAttribute('aria-label', `Travel to ${planet.name}`);
  travel.dataset['travel'] = '';
  const again = button('Mission again', () => actions.onAgain(), 'button button--small');
  const more = button(isOpen ? 'Less' : 'More', () => actions.onMore(), 'button button--small');
  more.setAttribute('aria-expanded', String(isOpen));
  more.setAttribute('aria-label', `${isOpen ? 'Less' : 'More'} about ${planet.name}`);
  more.dataset['more'] = '';

  const place = el(
    'div',
    { className: 'briefing__place' },
    el('h2', { className: 'heading', text: planet.name }),
    el('p', { className: 'planet-card__nickname', text: planet.nickname }),
    isOpen && el('p', { className: 'briefing__news', text: it.news }),
  );
  if (!isOpen) {
    return el(
      'div',
      { className: 'briefing briefing--short' },
      place,
      closed
        ? el('p', { className: 'briefing__line briefing__closed', text: closed.why })
        : el(
            'div',
            { className: 'briefing__line' },
            el('p', { text: it.isMissionDone ? `${it.mission} ✓` : it.mission }),
            el('p', { className: 'briefing__hint', text: it.news }),
          ),
      el('div', { className: 'briefing__buttons' }, more, it.isMissionDone && again, travel),
    );
  }
  return el(
    'div',
    { className: 'briefing' },
    place,
    el(
      'div',
      { className: 'briefing__mission' },
      el('p', { className: 'eyebrow', text: it.isMissionDone ? 'Mission done ✓' : 'Mission' }),
      el('p', { className: 'briefing__title', text: it.mission }),
      closed
        ? el('p', { className: 'briefing__closed', text: closed.why })
        : el('p', { className: 'briefing__dangers', text: it.dangers.join(' · ') }),
      difficulty(it.difficulty),
    ),
    el(
      'div',
      { className: 'briefing__prizes' },
      medalRow(it.medals, it.swift),
      el(
        'dl',
        { className: 'briefing__counts' },
        ...count(pebbles(1, 1), countFound(planet, scans), planet.targets.length, 'discoveries'),
        ...count(shardIcon(), shards.found, shards.total, 'shards'),
      ),
    ),
    el(
      'div',
      { className: 'briefing__go' },
      travel,
      it.isMissionDone
        ? again
        : el('p', { className: 'briefing__reward' }, 'Reward', shardIcon(), String(it.reward)),
      it.best !== undefined && el('p', { className: 'briefing__best', text: `Best time ${clockText(it.best)}` }),
      more,
    ),
  );
}
