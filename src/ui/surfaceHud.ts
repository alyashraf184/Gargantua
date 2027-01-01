import { COUNTER_SECONDS } from '../config/tuning';
import type { Prompt } from '../logic/prompts';
import type { Planet, Tag } from '../data/types';
import type { Place } from '../logic/comfort';
import type { Goal } from '../logic/goal';
import type { Services } from '../services';
import '../styles/surfaceHud.css';
import { pebbles } from './agate';
import { EdgeGlow, type Glow } from './edgeGlow';
import { el } from './dom';
import { hudButton } from './hudButton';
import { GoalArrow, type Pointer } from './goalArrow';
import { GoalBar } from './goalBar';
import type { Obstacle } from './obstacles';
import { PromptLine } from './promptLine';
import { ReadingTimer } from './readingTimer';
import { shardIcon } from './shardIcon';
import { ShyBoxes } from './shyBoxes';
import { SuitMeter } from './suitMeter';
import { tagBadge } from './tag';
import { VitalsBox } from './vitalsBox';

export interface HudActions {
  onLogbook(): void;
  onReality(): void;
  onPause(): void;
}

/** What each tag turns into in Reality View. */
const LOOKS_LIKE: Readonly<Record<Tag, string>> = {
  measured: 'full color',
  theory: 'dashed outline',
  imagined: 'faint wireframe',
};

/** Where the counter comes up. See .hud__counts in surfaceHud.css. */
const COUNTER = { x: 1172, y: 84 };
const CATCH_MS = 560;
/** Everybody knows it after these many times. */
const EXPLAINS = 3;
/** How often it was shown since the game was opened. */
let timesExplained = 0;

function legend(): HTMLElement {
  return el(
    'div',
    { className: 'hud-box hud__legend' },
    el('p', { className: 'eyebrow', text: 'What is real here?' }),
    ...(['measured', 'theory', 'imagined'] as const).map((tag) =>
      el('p', { className: 'hud__legend-row' }, tagBadge(tag), el('span', { text: LOOKS_LIKE[tag] })),
    ),
  );
}

/** Everything that lies on top of the picture while walking on a planet. */
export class SurfaceHud {
  private readonly root: HTMLElement;
  private readonly corner: HTMLElement;
  /** The last numbers of both counters. */
  private readonly counted: { scans?: number; shards?: number } = {};
  /** The boxes in the corners and at the edges, which no name tag should cover. */
  readonly boxes: Obstacle[];
  private readonly scans = el('p', { className: 'hud__count' });
  private readonly shards = el('p', { className: 'hud__count' });
  private readonly counts = el('div', { className: 'hud-box hud__counts' }, this.scans, this.shards);
  private readonly timers: { scans: ReadingTimer; shards: ReadingTimer };
  private vitals: VitalsBox | undefined;
  private readonly goal: GoalBar;
  private readonly arrow = new GoalArrow();
  private readonly glow = new EdgeGlow();
  private readonly suit: SuitMeter;
  private readonly prompt = new PromptLine();
  private readonly legend = legend();
  private readonly realityButton: HTMLButtonElement;
  private readonly bookButton: HTMLButtonElement;
  private readonly remove: () => void;
  private readonly shy: ShyBoxes;

  /** @param isArriving the picture and the name come first, and the boxes a moment later */
  constructor(
    private readonly app: Services,
    planet: Planet,
    actions: HudActions,
    isArriving: boolean,
  ) {
    this.suit = new SuitMeter(planet.hazard.kind);
    this.realityButton = hudButton('Reality View', 'R', actions.onReality, 'eye');
    this.bookButton = hudButton('Logbook', 'L', actions.onLogbook, 'book');
    this.timers = { scans: new ReadingTimer(app.ui), shards: new ReadingTimer(app.ui) };
    for (const it of [this.scans, this.shards, this.counts]) it.hidden = true;
    this.corner = el('div', { className: 'hud__corner' }, this.suit.element);
    this.goal = new GoalBar(app.ui);
    this.boxes = [{ element: this.counts }, this.suit, this.goal, this.arrow];
    this.root = el(
      'div',
      { className: isArriving ? 'hud hud--arriving' : 'hud' },
      ...this.glow.elements,
      this.corner,
      el(
        'div',
        { className: 'hud__buttons' },
        this.bookButton,
        this.realityButton,
        hudButton('Pause', 'Esc', actions.onPause, 'pause'),
      ),
      this.counts,
      this.legend,
      this.arrow.mark,
      this.arrow.element,
      this.prompt.element,
    );
    this.setPrompt(null);
    this.setReality(false);
    this.remove = app.ui.attach(this.root);
    this.shy = new ShyBoxes(this.boxes);
  }

  setScans(found: number, total: number): void {
    this.scans.replaceChildren(pebbles(found, total), `${found} of ${total} found`);
    this.markNews();
    this.flash('scans', found);
  }

  /** A dot on the logbook, as long as there is something in it that nobody has read. */
  markNews(): void {
    this.bookButton.classList.toggle('hud__button--news', this.app.save.unread.size > 0);
  }

  /** Crystal shards that were found on this planet. */
  setShards(found: number, total: number): void {
    this.shards.replaceChildren(shardIcon(), `${found} of ${total} shards`);
    this.flash('shards', found);
  }

  /**
   * A shard flies from the world to its counter, and only counts when it arrives there.
   *
   * @param from where it was on the screen
   */
  catchShard(from: { x: number; y: number }, found: number, total: number): void {
    if (this.app.settings.values.reducedMotion) return this.setShards(found, total);
    const shard = el('span', { className: 'caught-shard', attributes: { 'aria-hidden': 'true' } }, shardIcon());
    this.root.append(shard);
    const at = (share: number): string => {
      // Up first, and then over to the corner, like something that is thrown.
      const x = from.x + (COUNTER.x - from.x) * share;
      const y = from.y + (COUNTER.y - from.y) * share - 4 * share * (1 - share) * 70;
      return `translate(${x}px, ${y}px) rotate(${share * 300}deg) scale(${1.7 - share * 0.9})`;
    };
    const steps = Array.from({ length: 9 }, (_, i) => ({ transform: at(i / 8), opacity: i === 8 ? 0.4 : 1 }));
    void shard.animate(steps, { duration: CATCH_MS, easing: 'cubic-bezier(0.45, 0, 0.75, 0.9)' }).finished.then(
      () => {
        shard.remove();
        this.setShards(found, total);
      },
      () => shard.remove(),
    );
  }

  /** Shows a counter for a moment, but only if it has really changed. */
  private flash(name: 'scans' | 'shards', found: number): void {
    const before = this.counted[name];
    this.counted[name] = found;
    if (before === undefined || before === found) return;
    this.setCounter(name, true);
    this.timers[name].start(COUNTER_SECONDS, () => this.setCounter(name, false));
  }

  private setCounter(name: 'scans' | 'shards', isOn: boolean): void {
    this[name].hidden = !isOn;
    this.counts.hidden = this.scans.hidden && this.shards.hidden;
  }

  /** Adds hearts and energy. Without this call it stays calm. */
  showVitals(mostHearts: number): void {
    this.vitals = new VitalsBox(mostHearts);
    // First in the corner, above everything that comes and goes. So the hearts never move.
    this.corner.prepend(this.vitals.element);
    this.boxes.push(this.vitals);
  }

  /** Fine to call every frame. @param energy from 0 to 1 */
  setVitals(hearts: number, energy: number): void {
    this.vitals?.set(hearts, energy);
  }

  /** What to do right now, and where that is. Fine to call every frame. */
  setGoal(goal: Goal, way: Pointer): void {
    this.goal.set(goal);
    this.arrow.set(way);
  }

  /** There is not enough energy for what the player wants. */
  refuse(): void {
    this.vitals?.refuse();
  }

  /** `level` is 1 when the suit is perfectly comfortable and 0 when it is not. */
  setComfort(level: number, place: Place): void {
    this.suit.set(level, place);
  }

  /** Something just hurt. */
  hit(): void {
    this.glow.hit();
  }

  /** The edges of the picture show how the explorer feels. @param strength from 0 to 1 */
  setGlow(kind: Glow | undefined, strength: number): void {
    this.glow.set(kind, strength);
  }

  /** Boxes in front of something important become see-through. */
  makeWayFor(spots: readonly { x: number; y: number }[]): void {
    this.shy.update(spots);
  }

  /** One short hint near the bottom, or null for none. Fine to call every frame. */
  setPrompt(content: Prompt | null): void {
    this.prompt.set(content);
  }

  /** Marks the button while Reality View is on. The first few times, a legend explains what you see. */
  setReality(on: boolean): void {
    if (on) timesExplained++;
    this.legend.hidden = !on || timesExplained > EXPLAINS;
    this.realityButton.setAttribute('aria-pressed', String(on));
  }

  /** Fades the boxes away for a quiet moment, and brings them back. Only the goal always stays. */
  setQuiet(isQuiet: boolean): void {
    this.root.classList.toggle('hud--quiet', isQuiet);
    this.goal.setQuiet(isQuiet);
  }

  destroy(): void {
    this.timers.scans.stop();
    this.timers.shards.stop();
    this.shy.destroy();
    this.goal.destroy();
    this.remove();
  }
}
