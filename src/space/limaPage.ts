import { keepsakesIn } from '../data/camps';
import { PLANETS } from '../data/planets';
import { MESSAGES, LIMA } from '../data/story';
import { lightsOn } from '../logic/goal';
import type { Travels } from '../logic/trip';
import '../styles/limaPage.css';
import { el } from '../ui/dom';
import type { ExtraPage } from '../ui/logbook';
import { forgottenThings } from '../ui/forgotten';
import { LimaLights } from '../ui/limaLights';
import { keepNamesTogether } from '../ui/planetNames';
import { tagBadge } from '../ui/tag';

/** Everything she has said and forgotten so far. There is no page before the first sign of her. */
export function limaPages(travels: Travels, isCalm: boolean): ExtraPage[] {
  const on = lightsOn(PLANETS, travels, isCalm);
  const hasFound = keepsakesIn(travels.steps).length > 0;
  return on.size === 0 && !hasFound ? [] : [{ id: 'lima', label: LIMA, build: () => buildPage(on, travels.steps) }];
}

function buildPage(on: ReadonlySet<number>, steps: ReadonlySet<string>): HTMLElement {
  const nameOf = (id: string): string | undefined => PLANETS.find((planet) => planet.id === id)?.name;
  const heard = MESSAGES.filter((_, index) => on.has(index));
  return el(
    'article',
    { className: 'lima-page' },
    el(
      'header',
      { className: 'lima-page__top' },
      el(
        'div',
        {},
        el('p', { className: 'eyebrow', text: `${on.size} of ${MESSAGES.length} lights are on` }),
        el('h2', { className: 'heading', text: 'What Lima left behind' }),
        tagBadge('imagined'),
      ),
      new LimaLights(on, 'lima-page__lights').element,
    ),
    forgottenThings(steps, nameOf),
    el(
      'dl',
      { className: 'lima-page__messages' },
      ...heard.flatMap(({ planetId, said }) => [
        el('dt', { text: nameOf(planetId) }),
        el('dd', { className: 'story', text: keepNamesTogether(said.join(' ')) }),
      ]),
    ),
  );
}
