import { PLANETS } from '../data/planets';
import type { Planet } from '../data/types';
import { formatDistance } from '../logic/format';
import type { Point } from '../logic/lens';
import {
  countAllFound,
  countAllTargets,
  countFound,
  recommendedPlanet,
  type Scans,
} from '../logic/progress';
import type { PlanetSpot, SystemSpot } from '../logic/starMapLayout';
import { pebbles } from '../ui/agate';
import { button, el } from '../ui/dom';
import { planetCard, secretCard } from './planetCard';

/** What the scene does when something on the map is used. */
export interface MapActions {
  /** Called with undefined when the chosen place is not a planet. */
  onChoose(planet: Planet | undefined): void;
  onTravel(planet: Planet): void;
  onTravelToSecret(): void;
  onLogbook(planet: Planet | undefined): void;
  onSettings(): void;
  onBack(): void;
}

/** All HTML on the star map: a button on every planet, their names and the card. */
export class MapMenu {
  readonly element: HTMLElement;
  private readonly places = el('div', { className: 'star-map__places' });
  private readonly card = el('section', {
    className: 'panel star-map__card',
    attributes: { 'aria-label': 'The place you picked', 'aria-live': 'polite' },
  });
  private readonly suggested: Planet | undefined;
  private chosen: Planet | undefined;

  constructor(
    systems: readonly SystemSpot[],
    private readonly scans: Scans,
    private readonly actions: MapActions,
  ) {
    this.suggested = recommendedPlanet(PLANETS, scans);
    const startWith = this.suggested ?? PLANETS[0];
    const spots = systems.flatMap(({ planets }) => planets);
    for (const spot of spots) {
      const place = this.planetButton(spot);
      if (spot.planet === startWith) place.dataset['autofocus'] = '';
      this.places.append(place);
    }

    const found = countAllFound(PLANETS, scans);
    const total = countAllTargets(PLANETS);
    this.element = el(
      'section',
      { className: 'star-map', attributes: { 'aria-label': 'Star map' } },
      ...systems.map(systemName),
      this.places,
      this.card,
      el(
        'header',
        { className: 'star-map__top' },
        el('h1', { className: 'heading', text: 'Star map' }),
        el('p', { className: 'star-map__total', text: `${found}/${total} discoveries` }),
        el(
          'nav',
          { className: 'star-map__nav' },
          button('Logbook', () => actions.onLogbook(this.chosen), 'button button--small'),
          button('Settings', () => actions.onSettings(), 'button button--small'),
          button('Back to title', () => actions.onBack(), 'button button--small'),
        ),
      ),
    );
  }

  /** L opens the logbook, like everywhere else in the game. */
  useKey(code: string): boolean {
    if (code !== 'KeyL') return false;
    this.actions.onLogbook(this.chosen);
    return true;
  }

  /** Dim everything that is not the sky, so the eye goes to the stars. */
  setHushed(isHushed: boolean): void {
    this.element.classList.toggle('is-hushed', isHushed);
  }

  /** Add the place without a name. */
  showSecret({ x, y }: Point, size: number, wasSeen: boolean): void {
    const place = placeButton({ x, y }, size, el('span', { className: 'spot__name', text: '?' }));
    place.classList.add('spot--secret');
    this.wire(place, () => {
      this.chosen = undefined;
      this.actions.onChoose(undefined);
      this.card.replaceChildren(secretCard(wasSeen, () => this.actions.onTravelToSecret()));
    });
    this.places.append(place);
  }

  private planetButton({ planet, size, x, y }: PlanetSpot): HTMLButtonElement {
    const found = countFound(planet, this.scans);
    const total = planet.targets.length;
    const place = placeButton(
      { x, y },
      size,
      planet === this.suggested &&
        el('span', { className: 'spot__next', text: 'Good place to go next' }),
      el('span', { className: 'spot__name' }, planet.name, pebbles(found, total)),
      el('span', { className: 'hidden-text', text: `. ${found} of ${total} scanned.` }),
    );
    this.wire(place, () => {
      this.chosen = planet;
      this.actions.onChoose(planet);
      this.card.replaceChildren(
        planetCard(planet, this.scans, () => this.actions.onTravel(planet)),
      );
    });
    return place;
  }

  /** Reaching a place shows its card. Pressing it goes on to the Travel button. */
  private wire(place: HTMLButtonElement, choose: () => void): void {
    const show = (): void => {
      if (place.getAttribute('aria-pressed') === 'true') return;
      for (const other of this.places.children) other.setAttribute('aria-pressed', 'false');
      place.setAttribute('aria-pressed', 'true');
      choose();
    };
    place.setAttribute('aria-pressed', 'false');
    place.addEventListener('focus', show);
    place.addEventListener('click', () => {
      show(); // some browsers do not focus a button when it is clicked
      this.card.querySelector<HTMLElement>('[data-travel]')?.focus();
    });
  }
}

function placeButton(
  { x, y }: Point,
  radius: number,
  ...children: (Node | false)[]
): HTMLButtonElement {
  const place = el('button', { className: 'spot', attributes: { type: 'button' } }, ...children);
  const width = `${radius * 2 + 16}px`;
  Object.assign(place.style, { left: `${x}px`, top: `${y}px`, width, height: width });
  return place;
}

function systemName({ system, x, y, planets, dots, starSize }: SystemSpot): HTMLElement {
  const top = Math.min(y - starSize, ...[...planets, ...dots].map((spot) => spot.y - spot.size));
  const label = el(
    'p',
    { className: 'system-name' },
    el('strong', { text: system.name }),
    `${formatDistance(system.distanceLightYears.value)} away`,
  );
  Object.assign(label.style, { left: `${x}px`, top: `${top - 26}px` });
  return label;
}
