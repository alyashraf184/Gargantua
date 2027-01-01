/** Who is talking. Only the newest message of each speaker counts. */
export type Speaker = 'notice' | 'find' | 'lima' | 'radio' | 'thought';

/** If several messages wait, this one goes first. */
const ORDER: readonly Speaker[] = ['notice', 'find', 'lima', 'radio', 'thought'];

/** A short pause between two messages, so that they do not chase each other. */
export const BREATH_SECONDS = 0.7;

export interface Message {
  from: Speaker;
  /** How long it stays on the screen. */
  seconds: number;
  /** It is dropped after waiting this long, because nobody needs it any more. */
  patience: number;
  /** It is about the danger itself, so it may be shown in the middle of it. */
  isUrgent?: boolean;
  /** It answers something that the player has just done. So it does not even wait for the sky. */
  isAnswer?: boolean;
  /** @param isAgain true if it was interrupted before */
  show(isAgain: boolean): void;
  hide(): void;
}

/** What else is going on. All of it is more important than a normal message. */
export interface Scene {
  /** Something is after the player. */
  isInDanger: boolean;
  /** A hint about something the player can do right here. */
  hasHandyHint: boolean;
  /** A big moment has the screen for itself. */
  isBigMoment: boolean;
  /** Something big happens in the sky, and nobody should talk about something else now. */
  isSkyMoment: boolean;
}

interface Waiting {
  message: Message;
  for: number;
  isAgain: boolean;
}

/** Lets messages take turns, so there is never more than one on the screen. */
export class MessageQueue {
  private waiting: Waiting[] = [];
  private current: { message: Message; for: number } | undefined;
  private breath = 0;

  /** True while a message is on the screen. */
  get isShowing(): boolean {
    return this.current !== undefined;
  }

  /**
   * True while there is something to read that is not about the danger itself. Nobody should be
   * hunted then. The answer to something that you did counts from the beginning, also while it
   * still waits for its turn. Otherwise, a danger could begin right before it.
   */
  get isWorthReading(): boolean {
    const isWaitingForAnswer = this.waiting.some(({ message }) => message.isAnswer);
    return isWaitingForAnswer || (this.current !== undefined && !this.current.message.isUrgent);
  }

  /** True while nothing is on the screen, and nothing waits. */
  get isEmpty(): boolean {
    return !this.current && this.waiting.length === 0;
  }

  /** True while a message from this speaker is on the screen, or still waits. */
  has(from: Speaker): boolean {
    return this.current?.message.from === from || this.waiting.some(({ message }) => message.from === from);
  }

  /** The newest words of a speaker replace the older ones. */
  add(message: Message): void {
    this.drop(message.from);
    this.waiting.push({ message, for: 0, isAgain: false });
  }

  drop(from: Speaker): void {
    this.waiting = this.waiting.filter(({ message }) => message.from !== from);
    if (this.current?.message.from === from) this.finish();
  }

  /** Somebody reads faster than others. So what this speaker says now is over sooner. */
  hurry(from: Speaker, seconds: number): void {
    if (this.current?.message.from === from) this.current.for += seconds;
  }

  /** Call every frame, but with 0 seconds while a window is open. */
  update(seconds: number, scene: Scene): void {
    const { isInDanger, hasHandyHint, isBigMoment, isSkyMoment } = scene;
    const mayTalk = ({ isUrgent, isAnswer }: Message): boolean =>
      isUrgent === true || !(isInDanger || hasHandyHint || isBigMoment || (isSkyMoment && !isAnswer));

    this.breath = Math.max(0, this.breath - seconds);
    if (this.current) {
      const { message } = this.current;
      this.current.for += seconds;
      const isPushedAside = !message.isUrgent && this.waiting.some((it) => it.message.isUrgent);
      if (this.current.for >= message.seconds) this.finish();
      else if (!mayTalk(message) || isPushedAside) this.interrupt();
    }

    for (const it of this.waiting) it.for += seconds;
    this.waiting = this.waiting.filter((it) => it.for <= it.message.patience);
    if (this.current) return;

    const next = this.waiting
      .filter(({ message }) => mayTalk(message) && (message.isUrgent || this.breath === 0))
      .sort((a, b) => rank(a.message) - rank(b.message))[0];
    if (!next) return;
    this.waiting = this.waiting.filter((it) => it !== next);
    this.current = { message: next.message, for: 0 };
    next.message.show(next.isAgain);
  }

  /** Whoever has seen at least half of a message has read it. Otherwise it comes back. */
  private interrupt(): void {
    const { current } = this;
    if (!current) return;
    this.finish();
    if (current.for < current.message.seconds / 2) {
      this.waiting.push({ message: current.message, for: 0, isAgain: true });
    }
  }

  private finish(): void {
    this.current?.message.hide();
    this.current = undefined;
    this.breath = BREATH_SECONDS;
  }
}

const rank = ({ isUrgent, from }: Message): number => (isUrgent ? 0 : ORDER.length) + ORDER.indexOf(from);
