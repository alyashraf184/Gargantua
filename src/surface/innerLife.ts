import { THOUGHTS } from '../config/tuning';
import type { Planet } from '../data/types';
import type { MessageQueue } from '../logic/messageQueue';
import { Rest } from '../logic/rest';
import { ThoughtFinder } from '../logic/thoughts';
import type { Services } from '../services';
import { ThoughtLine } from '../ui/thoughtLine';

/** What goes on inside the explorer: small thoughts, and the wish to sit down. */
export class InnerLife {
  private readonly rest = new Rest();
  private readonly thoughts: ThoughtFinder;
  private readonly line: ThoughtLine;
  /** A quick tap can begin and end between two frames, and a mouse can move. */
  private wasTouched = false;

  constructor(
    app: Services,
    planet: Planet,
    private readonly messages: MessageQueue,
  ) {
    this.thoughts = new ThoughtFinder(planet.thoughts);
    this.line = new ThoughtLine(app);
    window.addEventListener('pointermove', this.noticeTouch);
    window.addEventListener('keydown', this.noticeTouch);
  }

  /** 0 is standing, 1 is sitting and looking at the sky. */
  get calm(): number {
    return this.rest.amount;
  }

  get isResting(): boolean {
    return this.rest.isResting;
  }

  /** @param isAnswer true if it belongs to something that you are doing right now, so that it cannot wait */
  think(text: string, isAnswer = false): void {
    this.messages.add({
      from: 'thought',
      isAnswer,
      seconds: THOUGHTS.showSeconds + text.length * THOUGHTS.showSecondsPerLetter,
      patience: THOUGHTS.patience,
      show: () => this.line.show(text),
      hide: () => this.line.hide(),
    });
  }

  /** Looks for a thought that belongs to this place. */
  wander(seconds: number, spot: { x: number; y: number }): void {
    const thought = this.thoughts.update(seconds, spot.x, spot.y);
    if (thought) this.think(thought.text);
  }

  /** @param isBusy true while the player does anything at all. */
  update(seconds: number, isBusy: boolean): void {
    this.rest.update(seconds, isBusy || this.wasTouched);
    this.wasTouched = false;
  }

  private readonly noticeTouch = (): void => {
    this.wasTouched = true;
  };

  destroy(): void {
    window.removeEventListener('pointermove', this.noticeTouch);
    window.removeEventListener('keydown', this.noticeTouch);
    this.line.destroy();
  }
}
