import type { Prompt } from '../logic/prompts';
import type { Planet, Tag } from '../data/types';
import type { Place } from '../logic/comfort';
import type { Services } from '../services';
import '../styles/surfaceHud.css';
import { pebbles } from './agate';
import { EdgeGlow, type Glow } from './edgeGlow';
import { el } from './dom';
import { hudButton } from './hudButton';
import { lettering } from './lettering';
import { EdgeArrow, MissionBox, type MissionState, type Side } from './missionBox';
import type { Obstacle } from './obstacles';
import { PromptLine } from './promptLine';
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

/** Where something is that you want to reach. */
export interface Direction {
  side: Side | undefined;
  /** For up and down: where the goal is on the screen, from the left. */
  x?: number;
  word: string;
  isUrgent: boolean;
}

/** Everything the boxes for danger and missions show. */
export interface AdventureState {
  hearts: number;
  /** From 0 to 1. */
  energy: number;
  mission: MissionState;
  way: Direction;
}

/** Everything that lies on top of the picture while walking on a planet. */
export class SurfaceHud {
  private readonly root: HTMLElement;
  private readonly corner: HTMLElement;
  /** The boxes in the corners and at the edges, which no name tag should cover. */
  readonly boxes: Obstacle[];
  private readonly scans = el('p', { className: 'hud__scans' });
  private readonly shards = el('p', { className: 'hud__scans' });
  private adventure: { vitals: VitalsBox; mission: MissionBox; arrow: EdgeArrow } | undefined;
  private readonly glow = new EdgeGlow();
  private readonly suit: SuitMeter;
  private readonly prompt = new PromptLine();
  private readonly legend = legend();
  private readonly realityButton: HTMLButtonElement;
  private readonly remove: () => void;
  private readonly shy: ShyBoxes;

  /** @param isArriving the picture and the name come first, and the boxes a moment later */
  constructor(app: Services, planet: Planet, actions: HudActions, isArriving: boolean) {
    this.suit = new SuitMeter(planet.hazard.kind);
    this.realityButton = hudButton('Reality View', 'R', actions.onReality);
    this.shards.hidden = true;
    const name = el('div', { className: 'hud-box' }, lettering(planet.name), this.scans, this.shards);
    this.corner = el('div', { className: 'hud__corner' }, name, this.suit.element);
    this.boxes = [{ element: name }, this.suit];
    this.root = el(
      'div',
      { className: isArriving ? 'hud hud--arriving' : 'hud' },
      ...this.glow.elements,
      this.corner,
      el(
        'div',
        { className: 'hud__buttons' },
        hudButton('Logbook', 'L', actions.onLogbook),
        this.realityButton,
        hudButton('Pause', 'Esc', actions.onPause),
      ),
      this.legend,
      this.prompt.element,
    );
    this.setScans(0, planet.targets.length);
    this.setPrompt(null);
    this.setReality(false);
    this.remove = app.ui.attach(this.root);
    this.shy = new ShyBoxes(this.boxes);
  }

  setScans(found: number, total: number): void {
    this.scans.replaceChildren(pebbles(found, total), `${found} of ${total} found`);
  }

  /** Crystal shards that were found on this planet. */
  setShards(found: number, total: number): void {
    this.shards.hidden = false;
    this.shards.replaceChildren(shardIcon(), `${found} of ${total} shards`);
  }

  /** Adds hearts, energy and the mission. Without this call it stays calm. */
  showAdventure(mostHearts: number): void {
    const vitals = new VitalsBox(mostHearts);
    const mission = new MissionBox();
    const arrow = new EdgeArrow();
    this.adventure = { vitals, mission, arrow };
    // Above the suit meter, which comes and goes. So the hearts never move.
    this.suit.element.before(vitals.element);
    this.root.append(mission.element, arrow.element);
    this.boxes.push(vitals, mission, arrow);
  }

  /** Fine to call every frame. */
  setAdventure({ hearts, energy, mission, way }: AdventureState): void {
    if (!this.adventure) return;
    this.adventure.vitals.set(hearts, energy);
    this.adventure.mission.set(mission);
    this.adventure.arrow.set(way);
  }

  /** There is not enough energy for what the player wants. */
  refuse(): void {
    this.adventure?.vitals.refuse();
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

  /** Shows the legend and marks the button while Reality View is on. */
  setReality(on: boolean): void {
    this.legend.hidden = !on;
    this.realityButton.setAttribute('aria-pressed', String(on));
  }

  /** Fades everything away for a quiet moment, and brings it back. */
  setQuiet(isQuiet: boolean): void {
    this.root.classList.toggle('hud--quiet', isQuiet);
  }

  destroy(): void {
    this.shy.destroy();
    this.remove();
  }
}
