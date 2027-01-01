import { songSeconds } from '../data/song';
import type { MessageQueue } from '../logic/messageQueue';
import { secondsToNext, spokenAt, talkSeconds } from '../logic/talk';
import type { Services } from '../services';
import { el } from '../ui/dom';
import { LimaBox } from '../ui/limaBox';
import { LimaLights } from '../ui/limaLights';
import type { Obstacle } from '../ui/obstacles';
import { shipPortrait } from '../ui/radioBox';

/** Her lights come first, and then the new one goes on. In seconds. */
const LIGHTS = { before: 1.4 };

/** The lights in the sky above her words. */
export interface Sky {
  /** The lights that are on, with the new one. */
  on: ReadonlySet<number>;
  /** The number of the light that goes on just now, if there is one. */
  fresh?: number;
}

/** Lima talks: her box, her voice, and her nine lights in the sky. */
export class LimaCall {
  private readonly box: LimaBox;
  private lights: LimaLights | undefined;
  private readonly lightsBox = el('div', { className: 'lima-sky', attributes: { 'aria-hidden': 'true' } });
  private readonly removeLights: () => void;
  private lines: readonly string[] = [];
  private sky: Sky | undefined;
  /** Seconds since the call began, or undefined if nobody talks. */
  private age: number | undefined;
  /** This long, there are only her lights and their song. */
  private intro = 0;
  private hasSung = false;
  private shown = -1;

  constructor(
    private readonly app: Services,
    private readonly messages: MessageQueue,
  ) {
    this.box = new LimaBox(app, shipPortrait);
    this.removeLights = app.ui.attach(this.lightsBox);
  }

  /** True while she talks, and while she waits for her turn. */
  get isOn(): boolean {
    return this.messages.has('lima');
  }

  /** What no name tag should cover. */
  get boxes(): Obstacle[] {
    return [this.box];
  }

  /**
   * @param then called as soon as she has said everything
   * @param isUrgent false if she waits until everybody else has finished
   */
  begin(lines: readonly string[], sky?: Sky, then?: () => void, isUrgent = true): void {
    const intro = sky ? LIGHTS.before + songSeconds(sky.on) : 0;
    this.messages.add({
      from: 'lima',
      seconds: intro + talkSeconds(lines),
      patience: Infinity,
      isUrgent,
      show: () => {
        this.lines = lines;
        this.sky = sky;
        this.intro = intro;
        this.age = 0;
        this.shown = -1;
        this.hasSung = false;
        this.app.audio.setHush(true);
        if (sky) this.showLights(sky);
      },
      hide: () => {
        this.stop();
        then?.();
      },
    });
  }

  /**
   * Somebody wants to go on: from the lights to the first line, and then from line to line.
   *
   * @returns how many seconds that saves. The mission waits for her, so it has to know.
   */
  next(): number {
    if (this.age === undefined) return 0;
    const seconds = secondsToNext(this.lines, this.age - this.intro, this.app.settings.values.reducedMotion);
    this.age += seconds;
    this.messages.hurry('lima', seconds);
    return seconds;
  }

  /** Call every frame, with 0 seconds while a window is open. */
  update(seconds: number, isHonest: boolean): void {
    this.lightsBox.classList.toggle('lima-sky--honest', isHonest);
    this.box.makeRoom(isHonest);
    if (this.age === undefined) return;
    this.age += seconds;
    if (this.sky && !this.hasSung && this.age >= LIGHTS.before) this.sing(this.sky);
    const spoken = spokenAt(this.lines, this.age - this.intro);
    if (!spoken) return this.box.hide();
    if (spoken.index !== this.shown) {
      this.shown = spoken.index;
      this.box.show(spoken.line);
    }
    if (this.box.type(spoken.age)) this.app.audio.play('lima-speaks');
  }

  destroy(): void {
    this.stop();
    this.removeLights();
    this.box.destroy();
  }

  private showLights({ on, fresh }: Sky): void {
    this.lights = new LimaLights(new Set([...on].filter((index) => index !== fresh)));
    this.lightsBox.replaceChildren(this.lights.element);
    this.lightsBox.classList.add('lima-sky--on');
  }

  private sing({ on }: Sky): void {
    this.hasSung = true;
    this.lights?.set(on);
    this.lights?.sing();
    this.app.audio.play('limas-song', { notes: [...on].sort((a, b) => a - b) });
  }

  private stop(): void {
    this.age = undefined;
    this.app.audio.setHush(false);
    this.box.hide();
    this.lightsBox.classList.remove('lima-sky--on');
  }
}
