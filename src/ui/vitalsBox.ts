import '../styles/vitalsBox.css';
import { el } from './dom';
import { picture, svg } from './svg';

/** Bands of a heart, from the rim to the middle, like a slice of agate. */
const BANDS = ['#7a2036', '#c8453f', '#8d2a45', '#ef7f5a', '#ffd3a6'];
const HEART = 'M0 34C-46 4-38-32-15-32-6-32-1-26 0-20 1-26 6-32 15-32 38-32 46 4 0 34Z';

/** The same for a plate of the ship: a small shield. */
const METAL = ['#5b4a63', '#cfc4bb', '#8f7f8d', '#f1e8dc', '#ffc98a'];
const SHIELD = 'M0 36C-22 26-34 8-34-14V-26C-20-26-8-29 0-34 8-29 20-26 34-26V-14C34 8 22 26 0 36Z';

/** What a box counts: hearts of the suit, or plates of the ship. */
export type LifeKind = 'hearts' | 'plates';

const SHAPES: Readonly<Record<LifeKind, { shape: string; bands: readonly string[] }>> = {
  hearts: { shape: HEART, bands: BANDS },
  plates: { shape: SHIELD, bands: METAL },
};

function life(kind: LifeKind): SVGSVGElement {
  const { shape, bands } = SHAPES[kind];
  const rings = bands.map((fill, i) =>
    svg('path', { d: shape, fill, transform: `translate(0 ${i * -0.6}) scale(${1 - i * 0.19})` }),
  );
  const empty = svg('path', { d: shape, class: 'heart__empty' });
  return picture('-42 -38 84 78', 'heart', empty, svg('g', { class: 'heart__full' }, ...rings));
}

/** The hearts and the energy of the suit, or the plates and the energy of the ship. */
export class VitalsBox {
  readonly element: HTMLElement;
  private readonly hearts: SVGSVGElement[];
  private readonly heartRow = el('div', { className: 'vitals__hearts', attributes: { role: 'img' } });
  private readonly bar = el('span', { className: 'vitals__fill' });
  /** Follows a moment later, so you see how much was used just now. */
  private readonly echo = el('span', { className: 'vitals__echo' });
  private readonly meter = el('span', { className: 'vitals__bar', attributes: { role: 'img' } }, this.echo, this.bar);
  private shownHearts = -1;
  private shownEnergy = -1;

  constructor(
    private readonly mostHearts: number,
    private readonly kind: LifeKind = 'hearts',
  ) {
    this.hearts = Array.from({ length: mostHearts }, () => life(kind));
    this.hearts.forEach((it, i) => it.style.setProperty('--turn', String(i)));
    this.heartRow.append(...this.hearts);
    const bolt = picture('0 0 24 24', 'vitals__bolt', svg('path', { d: 'M13 2 5 14h6l-1 8 9-13h-6z' }));
    this.element = el(
      'div',
      { className: 'hud-box vitals' },
      this.heartRow,
      el('div', { className: 'vitals__energy' }, bolt, this.meter),
    );
  }

  /** Fine to call every frame. @param energy from 0 to 1 */
  set(hearts: number, energy: number): void {
    if (hearts !== this.shownHearts) {
      const before = this.shownHearts;
      const isLess = hearts < before;
      this.shownHearts = hearts;
      this.hearts.forEach((it, i) => {
        it.classList.toggle('heart--lost', i >= hearts);
        // One that has just come back jumps for joy.
        it.classList.toggle('heart--back', before >= 0 && i >= before && i < hearts);
      });
      this.heartRow.setAttribute('aria-label', `${hearts} of ${this.mostHearts} ${this.kind}`);
      if (isLess) this.shake(this.heartRow);
      this.element.classList.toggle('vitals--low', hearts === 1);
    }
    const percent = Math.round(energy * 100);
    if (percent === this.shownEnergy) return;
    if (percent === 100 && this.shownEnergy >= 0) this.replay(this.meter, 'vitals--charged');
    this.shownEnergy = percent;
    this.bar.style.width = `${percent}%`;
    this.echo.style.width = `${percent}%`;
    this.meter.setAttribute('aria-label', `${percent}% energy`);
  }

  /** There is not enough energy for what the player wants. */
  refuse(): void {
    this.shake(this.meter);
  }

  private shake(part: HTMLElement): void {
    this.replay(part, 'vitals--shake');
  }

  private replay(part: HTMLElement, name: string): void {
    part.classList.remove(name);
    // Reading the size makes the browser notice that the class was gone.
    void part.offsetWidth;
    part.classList.add(name);
  }
}
