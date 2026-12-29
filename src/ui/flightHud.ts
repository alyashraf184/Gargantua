import type { Prompt } from '../logic/prompts';
import type { Services } from '../services';
import '../styles/flightHud.css';
import { el } from './dom';
import { FlightLine } from './flightLine';
import { hudButton } from './hudButton';
import type { Obstacle } from './obstacles';
import { PromptLine } from './promptLine';
import { RadioBox } from './radioBox';
import { shardIcon } from './shardIcon';
import { VitalsBox } from './vitalsBox';

export interface FlightHudActions {
  onReality(): void;
  onPause(): void;
  /** Left out on the first flight, because that one cannot be skipped. */
  onSkip?: () => void;
}

export interface FlightHudPlan {
  goal: string;
  plates: number;
  /** Where the singing stones are, from 0 to 1. */
  stones: readonly number[];
}

/** Everything that lies on top of the picture during a flight. */
export class FlightHud {
  readonly radio: RadioBox;
  /** What no name tag should cover. */
  readonly boxes: readonly Obstacle[];
  private readonly vitals: VitalsBox;
  private readonly shards = el('p', { className: 'hud-box flight-hud__shards' });
  private readonly line: FlightLine;
  private readonly prompt = new PromptLine();
  private readonly realityButton: HTMLButtonElement;
  private readonly root: HTMLElement;
  private readonly remove: () => void;

  constructor(app: Services, { goal, plates, stones }: FlightHudPlan, actions: FlightHudActions) {
    this.vitals = new VitalsBox(plates, 'plates');
    this.line = new FlightLine(goal, stones);
    this.realityButton = hudButton('Reality View', 'R', actions.onReality, 'eye');
    const buttons = el(
      'div',
      { className: 'flight-hud__buttons' },
      actions.onSkip && hudButton('Skip', 'Enter', actions.onSkip),
      this.realityButton,
      hudButton('Pause', 'Esc', actions.onPause, 'pause'),
    );
    this.root = el(
      'div',
      { className: 'flight-hud' },
      el(
        'div',
        { className: 'flight-hud__top' },
        el('div', { className: 'flight-hud__ship' }, this.vitals.element, this.shards),
        this.line.element,
        buttons,
      ),
      this.prompt.element,
    );
    this.setPrompt(null);
    this.setReality(false);
    this.remove = app.ui.attach(this.root);
    this.radio = new RadioBox(app, 'wide');
    this.boxes = [
      this.vitals,
      { element: this.shards },
      this.line,
      { element: buttons },
      this.prompt,
      this.radio,
    ];
  }

  /** Fine to call every frame. @param energy from 0 to 1 */
  setShip(plates: number, energy: number): void {
    this.vitals.set(plates, energy);
  }

  /** Fine to call every frame. @param progress from 0 to 1 */
  setWay(progress: number, stonesPassed: number): void {
    this.line.set(progress, stonesPassed);
  }

  setShards(found: number, total: number): void {
    this.shards.replaceChildren(shardIcon(), `${found} of ${total}`);
    this.shards.setAttribute('aria-label', `${found} of ${total} shards`);
  }

  /** One short hint, or null for none. Fine to call every frame. */
  setPrompt(content: Prompt | null): void {
    this.prompt.set(content);
  }

  /** Marks the button while Reality View is on. */
  setReality(on: boolean): void {
    this.realityButton.setAttribute('aria-pressed', String(on));
  }

  /** There is not enough energy for what the player wants. */
  refuse(): void {
    this.vitals.refuse();
  }

  /** The flight is over. Now the planet has the stage. */
  setQuiet(isQuiet: boolean): void {
    this.root.classList.toggle('flight-hud--quiet', isQuiet);
  }

  destroy(): void {
    this.radio.destroy();
    this.remove();
  }
}
