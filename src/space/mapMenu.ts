import { FINALE } from '../data/finale';
import { PLANETS } from '../data/planets';
import type { Planet } from '../data/types';
import type { Point } from '../logic/lens';
import { countFound } from '../logic/progress';
import type { PlanetSpot, SystemSpot } from '../logic/starMapLayout';
import { lightsOn } from '../logic/goal';
import { isOpen, isStopDone, nextStop, progressText, type Travels } from '../logic/trip';
import { button, el, placeIn } from '../ui/dom';
import { LimaLights } from '../ui/limaLights';
import { progressRing } from '../ui/progressRing';
import { shardIcon } from '../ui/shardIcon';
import { picture, svg } from '../ui/svg';
import { briefing, type PlanetAdventure } from './briefing';
import { airColorOf } from './marble';
import { lockedCard, planetCard, secretCard, signalCard } from './planetCard';

/** A small star with four points, for a planet whose machine works again. */
const STAR = 'M0-9Q1.4-1.4 9 0Q1.4 1.4 0 9Q-1.4 1.4-9 0Q-1.4-1.4 0-9Z';
/** A small padlock, for a planet that comes later. */
const LOCK = 'M-5-1V-4A5 5 0 0 1 5-4V-1H6.5V8H-6.5V-1ZM-2.6-1H2.6V-4A2.6 2.6 0 0 0-2.6-4Z';
/** How wide the nine lights are on the map. The same number is in star-map.css. */
export const SIGNAL_WIDTH = 132;
/** Half the width of the place that you can press. */
const SIGNAL_SIZE = 40;

/** What the scene does when something on the map is used. */
export interface MapActions {
  /** Called with undefined when the chosen place is not a planet. */
  onChoose(planet: Planet | undefined): void;
  /** The mouse is above a planet, or above none any more. */
  onPoint(planet: Planet | undefined): void;
  /** The mouse is here now, in pixels of our own. */
  onLook(place: Point): void;
  /** Somebody clicked on the sky between the planets. */
  onTouchSky(place: Point): void;
  onTravel(planet: Planet): void;
  /** Play a finished mission again. */
  onAgain(planet: Planet): void;
  onTravelToSecret(): void;
  onLogbook(planet: Planet | undefined): void;
  onSettings(): void;
  onWorkshop(): void;
  onBack(): void;
}

/** What the map knows about danger, missions and shards. It asks again every time. */
export interface MapAdventure {
  /** Shards in the purse, and whether they are enough for something new. */
  purse(): { shards: number; canBuild: boolean };
  about(planet: Planet): PlanetAdventure | undefined;
}

/** All HTML on the star map: a button on every planet, their names and the card. */
export class MapMenu {
  readonly element: HTMLElement;
  private readonly places = el('div', { className: 'star-map__places' });
  private readonly card = el('section', {
    className: 'panel star-map__card',
    attributes: { 'aria-label': 'The place you picked', 'aria-live': 'polite' },
  });
  private readonly logbook = button('Logbook', () => this.actions.onLogbook(this.chosen), 'button button--small star-map__logbook');
  private readonly workshop = button('', () => this.actions.onWorkshop(), 'button button--small star-map__workshop');
  private readonly suggested: Planet | undefined;
  private chosen: Planet | undefined;
  private signal: HTMLButtonElement | undefined;
  /** Somebody wants to see all details. That stays so from planet to planet. */
  private isOpen = false;

  constructor(
    systems: readonly SystemSpot[],
    private readonly travels: Travels & { readonly unread: ReadonlySet<string> },
    private readonly actions: MapActions,
    /** Undefined in calm mode. */
    private readonly adventure: MapAdventure | undefined,
    /** Where we have just been, if anywhere. */
    cameFrom: Planet | undefined,
    /** Her last signal can be reached now, and nobody has been there yet. */
    isCalled: boolean,
  ) {
    const isCalm = adventure === undefined;
    // As soon as all nine lights are on, there is only one place to go.
    this.suggested = isCalled ? undefined : nextStop(PLANETS, travels, isCalm);
    const isBusyThere = cameFrom !== undefined && !isStopDone(cameFrom, travels, isCalm);
    const startWith = (isBusyThere ? cameFrom : this.suggested) ?? cameFrom ?? PLANETS[0];
    const spots = systems.flatMap(({ planets }) => planets);
    for (const [index, spot] of spots.entries()) {
      const place = this.planetButton(spot);
      place.style.setProperty('--turn', String(index));
      if (spot.planet === startWith) place.dataset['autofocus'] = '';
      this.places.append(place);
    }

    this.element = el(
      'section',
      { className: 'star-map', attributes: { 'aria-label': 'Star map' } },
      this.places,
      this.card,
      el(
        'header',
        { className: 'star-map__top' },
        el('h1', { className: 'hidden-text', text: 'Star map' }),
        el(
          'nav',
          { className: 'star-map__nav' },
          button('Title', () => actions.onBack(), 'button button--small'),
          button('Settings', () => actions.onSettings(), 'button button--small'),
        ),
        // The middle belongs to the goal. See goalBar.ts.
        el(
          'div',
          {},
          el('nav', { className: 'star-map__nav star-map__nav--right' }, this.logbook, adventure && this.workshop),
          el('p', { className: 'star-map__total', text: progressText(PLANETS, travels, isCalm) }),
        ),
      ),
    );
    const { element } = this;
    element.addEventListener('pointermove', (event) => actions.onLook(placeIn(element, event)));
    element.addEventListener('pointerdown', (event) => {
      if (event.target === element || event.target === this.places) actions.onTouchSky(placeIn(element, event));
    });
    this.refresh();
  }

  /** Move all names and rings along with the picture below them. */
  follow({ x, y }: Point, closeness: number): void {
    this.places.style.transform = `translate(${x.toFixed(2)}px, ${y.toFixed(2)}px) scale(${closeness.toFixed(4)})`;
  }

  /** The ship takes off, so all words step aside. */
  leave(): void {
    this.element.classList.add('star-map--leaves');
  }

  /** For a lesson about it. */
  get workshopButton(): HTMLElement {
    return this.workshop;
  }

  /** Is the card small right now? Then there is room for a big planet next to it. */
  get isCardSmall(): boolean {
    return this.card.classList.contains('star-map__card--short');
  }

  /** Something was built, so the purse and the card may have changed. */
  refresh(): void {
    this.logbook.classList.toggle('star-map__logbook--news', this.travels.unread.size > 0);
    if (this.adventure) {
      const { shards, canBuild } = this.adventure.purse();
      this.workshop.replaceChildren('Workshop', shardIcon(), String(shards));
      this.workshop.setAttribute('aria-label', `Workshop, you have ${shards} shards`);
      this.workshop.classList.toggle('star-map__workshop--inviting', canBuild);
    }
    if (this.chosen) this.showCard(this.chosen);
  }

  /** A new card has new buttons. Whoever plays with the keyboard should not get lost because of that. */
  findFocus(): void {
    if (!this.element.contains(document.activeElement)) this.focusTravel();
  }

  private focusTravel(): void {
    this.card.querySelector<HTMLElement>('[data-travel]')?.focus();
  }

  /** Is it this planet's turn already? */
  private isOpenNow(planet: Planet): boolean {
    return isOpen(PLANETS, planet, this.travels, this.adventure === undefined);
  }

  /** Not yet! The card says what comes first, and leads there. */
  private showLocked(planet: Planet): void {
    const next = this.suggested ?? PLANETS[0];
    const onNext = (): void => {
      const place = [...this.places.children].find((it) => (it as HTMLElement).dataset['planet'] === next.id);
      (place as HTMLElement | undefined)?.focus();
      this.focusTravel();
    };
    this.card.style.setProperty('--planet', airColorOf(planet).join(' '));
    this.card.classList.add('star-map__card--short');
    this.card.replaceChildren(lockedCard(planet, next, onNext));
  }

  private showCard(planet: Planet): void {
    if (!this.isOpenNow(planet)) return this.showLocked(planet);
    const onTravel = (): void => this.actions.onTravel(planet);
    const onAgain = (): void => this.actions.onAgain(planet);
    const onMore = (): void => {
      this.isOpen = !this.isOpen;
      this.showCard(planet);
      // The old button is gone, so the focus moves on to the new one.
      this.card.querySelector<HTMLElement>('[data-more]')?.focus();
    };
    const about = this.adventure?.about(planet);
    this.card.style.setProperty('--planet', airColorOf(planet).join(' '));
    this.card.classList.toggle('star-map__card--short', about !== undefined && !this.isOpen);
    const { scans } = this.travels;
    this.card.replaceChildren(
      about ? briefing(planet, scans, about, this.isOpen, { onMore, onTravel, onAgain }) : planetCard(planet, scans, onTravel),
    );
  }

  /** L opens the logbook, like everywhere else in the game. */
  useKey(code: string): boolean {
    // From any planet, down leads to its own Travel button, and up leads back.
    const isOnCard = this.card.contains(document.activeElement);
    if (code === 'ArrowDown' && !isOnCard && !this.hasPlaceBelow(document.activeElement)) {
      this.focusTravel();
      return true;
    }
    if (code === 'ArrowUp' && isOnCard) {
      this.places.querySelector<HTMLElement>('[aria-pressed="true"]')?.focus();
      return true;
    }
    if (code !== 'KeyL') return false;
    this.actions.onLogbook(this.chosen);
    return true;
  }

  /** Is there another planet right below this one? Then the down key goes there first. */
  private hasPlaceBelow(place: Element | null): boolean {
    if (!place) return false;
    const { left, top } = place.getBoundingClientRect();
    return [...this.places.children].some((other) => {
      const box = other.getBoundingClientRect();
      return box.top > top + 60 && Math.abs(box.left - left) < 120;
    });
  }

  /** Dim everything that is not the sky, so the eye goes to the stars. */
  setHushed(isHushed: boolean): void {
    this.element.classList.toggle('is-hushed', isHushed);
  }

  /**
   * The nine lights stand where her last signal comes from.
   *
   * @param isLost true if all of them are on, and the place is about to show what it is
   */
  showSignal({ x, y }: Point, isLost: boolean): void {
    const on = lightsOn(PLANETS, this.travels, this.adventure === undefined);
    const lights = new LimaLights(on);
    const name = el('span', { className: 'spot__name', text: 'Her last signal' });
    this.signal = placeButton({ x, y }, SIGNAL_SIZE, lights.element, name);
    this.signal.classList.add('spot--signal');
    if (isLost) this.signal.disabled = true;
    else {
      this.wire(this.signal, () => {
        this.chosen = undefined;
        this.actions.onChoose(undefined);
        this.card.classList.add('star-map__card--short');
        this.card.replaceChildren(signalCard(on.size));
      });
    }
    this.places.append(this.signal);
  }

  /** Add the place without a name. Whoever has been there knows what it is called. */
  showSecret({ x, y }: Point, size: number, wasSeen: boolean): void {
    const place = placeButton({ x, y }, size, el('span', { className: 'spot__name', text: wasSeen ? FINALE.title : '?' }));
    place.classList.add('spot--secret');
    this.signal?.remove();
    this.wire(place, () => {
      this.chosen = undefined;
      this.actions.onChoose(undefined);
      this.card.classList.remove('star-map__card--short');
      this.card.replaceChildren(secretCard(wasSeen, () => this.actions.onTravelToSecret()));
    });
    this.places.append(place);
  }

  private planetButton({ planet, size, x, y }: PlanetSpot): HTMLButtonElement {
    const found = countFound(planet, this.travels.scans);
    const total = planet.targets.length;
    const isLocked = !this.isOpenNow(planet);
    const place = placeButton(
      { x, y },
      size,
      planet === this.suggested &&
        el('span', { className: 'spot__next', text: 'Next stop' }),
      isLocked ? picture('-10 -10 20 20', 'spot__lock', svg('path', { d: LOCK })) : progressRing(found, total),
      isStopDone(planet, this.travels, this.adventure === undefined) && picture('-10 -10 20 20', 'spot__done', svg('path', { d: STAR })),
      el('span', { className: 'spot__name', text: planet.name }),
      el('span', { className: 'hidden-text', text: isLocked ? '. Not open yet.' : `. ${found} of ${total} scanned.` }),
    );
    place.dataset['planet'] = planet.id;
    place.classList.toggle('spot--locked', isLocked);
    place.addEventListener('pointerenter', () => this.actions.onPoint(planet));
    place.addEventListener('pointerleave', () => this.actions.onPoint(undefined));
    this.wire(place, () => {
      this.chosen = planet;
      this.actions.onChoose(planet);
      this.showCard(planet);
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
      this.focusTravel();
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
