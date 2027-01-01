import type { Studio } from '../studio';
import { glide } from '../voice';
import type { Mood } from '../gameAudio';
import { Desk } from './desk';
import { Guests } from './guests';
import { ladderIn } from './ladder';
import { readHarmony, type Chord } from './notation';
import type { Orchestra } from './orchestra';
import { replyTo, type Cue, type Occasion } from './replies';
import { beatsOf, type Piece } from './score';
import type { MusicOutlets } from './seats';
import { clockOf, type Clock } from './tempo';

/** Notes are handed to the browser this many seconds early, so none comes late. */
const PLAN_AHEAD = 2.6;
/** The orchestra needs at least this long to jump to another place. */
const SHORTEST_NOTICE = 0.25;
/** A short pause before the very first note. */
const TAKE_A_BREATH = 0.12;
/** After this many fade lengths a concert is silent and gets taken apart. */
const FADES_UNTIL_GONE = 2.4;
const SHORTEST_GOODBYE = 0.15;
/** Each repeat of the echo is this much quieter, and nothing in it is brighter. */
const ECHO = { repeat: 0.42, darkAbove: 2300, level: 0.8, width: 0.75 };

/** A section that has begun, or will begin in a moment. */
interface Running {
  start: number;
  clock: Clock;
  beats: number;
  chords: readonly Chord[];
}

/** One piece being played. It keeps the time and calls every section when it is due. */
export class Concert {
  /** Everything goes through these two doors, so all of it can fade together. */
  private readonly doors: { dry: GainNode; hall: GainNode };
  private readonly outlets: MusicOutlets;
  private readonly desks = new Set<Desk>();
  private readonly guests: Guests;
  /** The section that sounds now, and maybe the one after it. */
  private running: Running[] = [];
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
    private mood: Mood,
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
    this.guests = new Guests(orchestra, this.outlets);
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

  setMood(mood: Mood): void {
    this.mood = mood;
    for (const desk of this.desks) desk.setMood(mood);
  }

  /**
   * Lets the orchestra answer something that just happened, in the chord that
   * is sounding right now.
   *
   * @returns false if it cannot answer, because nothing is playing yet
   */
  answer(occasion: Occasion, voice: number): boolean {
    const now = this.studio.context.currentTime;
    const cue = this.cueAt(now);
    if (!cue || !this.piece.answers) return false;
    this.guests.play(replyTo(occasion, cue, voice), now);
    return true;
  }

  /** The notes that small sounds may use right now, so that they belong to the music. */
  ladder(): readonly number[] | undefined {
    const cue = this.cueAt(this.studio.context.currentTime);
    return cue ? ladderIn(cue) : undefined;
  }

  /**
   * Drops everything that was planned and plays the great moment of the piece,
   * starting with the next bar.
   */
  arrive(): void {
    const { piece } = this;
    const now = this.studio.context.currentTime;
    const section = this.running.filter(({ start }) => start <= now).at(-1);
    const goal = piece.sections.reduce((last, { arrives }, index) => (arrives ? index : last), -1);
    if (!section || goal === -1 || piece.sections[this.current].arrives) return;
    let bar = 0;
    while (section.start + section.clock(bar) < now + SHORTEST_NOTICE) bar += piece.beatsPerBar;
    const at = section.start + section.clock(bar);
    for (const desk of this.desks) desk.stopAt(at);
    this.running = [section];
    this.current = goal - 1;
    this.nextStart = this.begin(at);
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
      this.guests.leave();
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
    const clock = clockOf(section, piece);
    for (const part of section.parts) {
      this.desks.add(new Desk(studio, orchestra, outlets, part, section, piece, clock, start, this.mood));
    }
    const beats = beatsOf(section, piece);
    const chords = readHarmony(section.harmony, piece.beatsPerBar);
    this.running = [...this.running.slice(-1), { start, clock, beats, chords }];
    return start + clock(beats);
  }

  /** What sounds at this moment, and when the next beat and the next chord come. */
  private cueAt(now: number): Cue | null {
    const section = this.running.filter(({ start }) => start <= now).at(-1);
    if (!section) return null;
    const { start, clock, beats, chords } = section;
    const secondsUntil = (beat: number): number => start + clock(beat) - now;
    const index = Math.max(0, chords.filter(({ beat }) => secondsUntil(beat) <= 0).length - 1);
    const chord = chords[index];
    const following = this.running.find((it) => it.start > start);
    const next = chords[index + 1] ?? following?.chords[0] ?? chord;
    let pulse = 0;
    while (pulse < beats && secondsUntil(pulse) <= 0.03) pulse += 0.5;
    return {
      chord,
      next,
      untilPulse: Math.max(0, secondsUntil(pulse)),
      pulse: this.piece.beatSeconds / 2,
      untilNext: Math.max(0, secondsUntil(chord.beat + chord.beats)),
    };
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
