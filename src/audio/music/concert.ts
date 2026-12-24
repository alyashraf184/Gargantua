import type { Studio } from '../studio';
import { glide } from '../voice';
import { Desk, type MusicOutlets } from './desk';
import type { Orchestra } from './orchestra';
import { beatsOf, type Piece } from './score';

/** Notes are handed to the browser this many seconds early, so none comes late. */
const PLAN_AHEAD = 0.9;
/** A short pause before the very first note. */
const TAKE_A_BREATH = 0.12;
/** After this many fade lengths a concert is silent and gets taken apart. */
const FADES_UNTIL_GONE = 2.4;
const SHORTEST_GOODBYE = 0.15;
/** Each repeat of the echo is this much quieter, and nothing in it is brighter. */
const ECHO = { repeat: 0.42, darkAbove: 2300, level: 0.8, width: 0.75 };

/** One piece being played. It keeps the time and calls every section when it is due. */
export class Concert {
  /** Everything goes through these two doors, so all of it can fade together. */
  private readonly doors: { dry: GainNode; hall: GainNode };
  private readonly outlets: MusicOutlets;
  private readonly desks = new Set<Desk>();
  /** When the next section starts. Unknown while the instruments are not ready. */
  private nextStart: number | undefined;
  private current: number;
  private level = 1;
  private goneAt = Infinity;

  constructor(
    private readonly studio: Studio,
    private readonly orchestra: Orchestra,
    outlets: { dry: AudioNode; hall: AudioNode },
    readonly piece: Piece,
    /** The number of the section to start with. */
    from: number,
    private readonly loudness: number,
    private discoveries: number,
    fadeSeconds: number,
  ) {
    const { context } = studio;
    this.current = from - 1;
    const door = (target: AudioNode): GainNode => {
      const gain = new GainNode(context, { gain: 0 });
      gain.connect(target);
      return gain;
    };
    this.doors = { dry: door(outlets.dry), hall: door(outlets.hall) };
    this.outlets = { ...this.doors, echo: this.makeEcho() };
    this.fadeTo(1, fadeSeconds);
    orchestra.prepare(piece);
  }

  /** The section that is playing, to continue there another time. */
  get section(): number {
    return Math.max(0, this.current);
  }

  setLevel(level: number, fadeSeconds: number): void {
    // The same wish again must not disturb a slow fade that is on its way.
    if (level === this.level) return;
    this.level = level;
    this.fadeTo(level, fadeSeconds);
  }

  setDiscoveries(share: number): void {
    this.discoveries = share;
    for (const desk of this.desks) desk.setDiscoveries(share);
  }

  /** Starts to fade out. Keep calling tick() until it says that all is gone. */
  leave(fadeSeconds: number): void {
    this.fadeTo(0, fadeSeconds);
    const goodbye = Math.max(SHORTEST_GOODBYE, fadeSeconds * FADES_UNTIL_GONE);
    this.goneAt = this.studio.context.currentTime + goodbye;
  }

  /** Returns true when the concert has gone and can be forgotten. */
  tick(now: number): boolean {
    if (now >= this.goneAt) {
      for (const door of Object.values(this.doors)) door.disconnect();
      return true;
    }
    if (this.nextStart === undefined) {
      if (!this.orchestra.isReady(this.piece)) return false;
      this.nextStart = now + TAKE_A_BREATH;
    }
    const until = now + PLAN_AHEAD;
    while (this.nextStart < until) this.nextStart = this.begin(Math.max(now, this.nextStart));
    for (const desk of this.desks) if (desk.tick(now, until)) this.desks.delete(desk);
    return false;
  }

  /** Hands out the sheet music of the next section. Returns when that one ends. */
  private begin(start: number): number {
    const { piece, studio, orchestra, outlets } = this;
    this.current += 1;
    if (this.current >= piece.sections.length) this.current = piece.repeatFrom;
    const section = piece.sections[this.current];
    for (const part of section.parts) {
      const desk = new Desk(studio, orchestra, outlets, part, section, piece, start, this.discoveries);
      this.desks.add(desk);
    }
    return start + beatsOf(section, piece) * piece.beatSeconds;
  }

  /** An echo that jumps from left to right, exactly in time with the music. */
  private makeEcho(): AudioNode {
    const { context } = this.studio;
    const delayTime = this.piece.echoBeats * this.piece.beatSeconds;
    const wait = (): DelayNode => new DelayNode(context, { delayTime, maxDelayTime: 2 });
    const [toLeft, toRight] = [wait(), wait()];
    const darker = new BiquadFilterNode(context, { type: 'lowpass', frequency: ECHO.darkAbove });
    const again = new GainNode(context, { gain: ECHO.repeat });
    toLeft.connect(darker).connect(toRight).connect(again).connect(toLeft);
    for (const [repeat, side] of [[darker, -1], [toRight, 1]] as const) {
      const pan = new StereoPannerNode(context, { pan: side * ECHO.width });
      const level = new GainNode(context, { gain: ECHO.level });
      repeat.connect(pan).connect(level);
      level.connect(this.doors.dry);
      level.connect(this.doors.hall);
    }
    return toLeft;
  }

  private fadeTo(level: number, seconds: number): void {
    const now = this.studio.context.currentTime;
    for (const door of Object.values(this.doors)) {
      glide(door.gain, this.loudness * level, now, seconds);
    }
  }
}
