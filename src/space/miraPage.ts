import { PLANETS } from '../data/planets';
import { MESSAGES, MIRA } from '../data/story';
import { lightsOn } from '../logic/goal';
import type { Travels } from '../logic/trip';
import '../styles/miraPage.css';
import { el } from '../ui/dom';
import type { ExtraPage } from '../ui/logbook';
import { MiraLights } from '../ui/miraLights';
import { keepNamesTogether } from '../ui/planetNames';
import { tagBadge } from '../ui/tag';

/** Everything she has said so far, to be read again. There is no page before her first message. */
export function miraPages(travels: Travels, isCalm: boolean): ExtraPage[] {
  const on = lightsOn(PLANETS, travels, isCalm);
  return on.size === 0 ? [] : [{ id: 'mira', label: MIRA, build: () => buildPage(on) }];
}

function buildPage(on: ReadonlySet<number>): HTMLElement {
  const nameOf = (id: string): string | undefined => PLANETS.find((planet) => planet.id === id)?.name;
  const heard = MESSAGES.filter((_, index) => on.has(index));
  return el(
    'article',
    { className: 'mira-page' },
    el(
      'header',
      { className: 'mira-page__top' },
      el(
        'div',
        {},
        el('p', { className: 'eyebrow', text: `${on.size} of ${MESSAGES.length} lights are on` }),
        el('h2', { className: 'heading', text: 'What Mira left behind' }),
        tagBadge('imagined'),
      ),
      new MiraLights(on, 'mira-page__lights').element,
    ),
    el(
      'dl',
      { className: 'mira-page__messages' },
      ...heard.flatMap(({ planetId, said }) => [
        el('dt', { text: nameOf(planetId) }),
        el('dd', { className: 'story', text: keepNamesTogether(said.join(' ')) }),
      ]),
    ),
  );
}
