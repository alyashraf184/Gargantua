import { FINALE } from '../data/finale';
import { MESSAGES } from '../data/story';
import type { Planet } from '../data/types';
import { systemOf } from '../data/planets';
import { formatCelsius, formatDistance, formatKelvin, formatTimesEarth } from '../logic/format';
import { relativeGravity } from '../logic/gravity';
import { countFound, type Scans } from '../logic/progress';
import { pebbles } from '../ui/agate';
import { button, el } from '../ui/dom';

/** The two kinds of temperature, and what they mean in a few words. */
const TEMPERATURE_KIND = {
  equilibrium: {
    name: 'equilibrium estimate',
    hint: 'from starlight alone, as if there were no air',
  },
  dayside: { name: 'measured dayside', hint: 'seen by a telescope, on the side facing the star' },
} as const;

function fact(label: string, value: string, ...hint: (string | Node)[]): HTMLElement {
  return el(
    'div',
    { className: 'fact' },
    el('dt', { className: 'eyebrow', text: label }),
    el('dd', { className: 'fact__value', text: value }),
    el('dd', { className: 'fact__hint' }, ...hint),
  );
}

/** The strip at the bottom of the map in calm mode: what is known about one planet. */
export function planetCard(
  planet: Planet,
  scans: Scans,
  onTravel: () => void,
): HTMLElement {
  const found = countFound(planet, scans);
  const total = planet.targets.length;
  const { massEarths, radiusEarths, temperature } = planet;
  const kind = TEMPERATURE_KIND[temperature.kind];

  const travel = button('Travel', onTravel, 'button button--main');
  travel.setAttribute('aria-label', `Travel to ${planet.name}`);
  travel.dataset['travel'] = '';

  return el(
    'div',
    { className: 'planet-card' },
    el(
      'div',
      { className: 'planet-card__about' },
      el('h2', { className: 'heading', text: planet.name }),
      el('p', { className: 'planet-card__nickname', text: planet.nickname }),
      el('p', { text: planet.intro }),
    ),
    el(
      'dl',
      { className: 'planet-card__facts' },
      fact(
        'Gravity',
        formatTimesEarth(relativeGravity(massEarths.value, radiusEarths.value), 2),
        'calculated from its mass and size',
      ),
      fact(
        'Temperature',
        `${formatCelsius(temperature.value)} (${formatKelvin(temperature.value)})`,
        el('strong', { text: kind.name }),
        `: ${kind.hint}`,
      ),
      fact(
        'Distance',
        formatDistance(systemOf(planet).distanceLightYears.value),
        'one light-year is how far light flies in a year',
      ),
    ),
    el(
      'div',
      { className: 'planet-card__go' },
      el(
        'p',
        { className: 'planet-card__progress' },
        pebbles(found, total),
        found === total ? `All ${total} scanned` : `${found} of ${total} scanned`,
      ),
      travel,
    ),
  );
}

/** The place of her last signal, as long as nobody can go there. */
export function signalCard(found: number): HTMLElement {
  return el(
    'div',
    { className: 'signal-card' },
    el('h2', { className: 'heading', text: 'Her last signal' }),
    el('p', { text: 'Each of her nine machines knows a part of the way.' }),
    el('p', { className: 'signal-card__count', text: `${found} of ${MESSAGES.length}` }),
  );
}

/** For the place without a name. It says nothing, on purpose. */
export function secretCard(wasSeen: boolean, onTravel: () => void): HTMLElement {
  const travel = button(wasSeen ? 'Fly there again' : 'Go there', onTravel, 'button button--main');
  travel.dataset['travel'] = '';
  return el(
    'div',
    { className: 'planet-card planet-card--secret' },
    el('h2', { className: 'heading', text: wasSeen ? FINALE.title : '?' }),
    travel,
  );
}

/** For a planet whose time has not come yet. */
export function lockedCard(planet: Planet, next: Planet, onNext: () => void): HTMLElement {
  const go = button(`Show ${next.name}`, onNext, 'button button--main');
  go.dataset['travel'] = '';
  return el(
    'div',
    { className: 'briefing briefing--short briefing--locked' },
    el(
      'div',
      { className: 'briefing__place' },
      el('h2', { className: 'heading', text: planet.name }),
      el('p', { className: 'planet-card__nickname', text: 'not yet' }),
    ),
    el(
      'div',
      { className: 'briefing__line' },
      el('p', { text: 'Lima flew here later' }),
      el('p', { className: 'briefing__hint', text: `First comes ${next.name}. Her message there tells you more.` }),
    ),
    el('div', { className: 'briefing__buttons' }, go),
  );
}
