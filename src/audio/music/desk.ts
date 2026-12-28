import type { Mood } from '../gameAudio';
import type { Instrument } from '../workshop/craft';
import type { Studio } from '../studio';
import { glide } from '../voice';
import type { Orchestra } from './orchestra';
import { type Touch, BLOOM, CLEAR, LOW, playNote, TOGETHER } from './playNote';
import { takeSeat, type MusicOutlets } from './seats';
import { playPhrase } from './soloist';
import { beatsOf, planPart, type Part, type Piece, type PlannedNote, type Section } from './score';
import type { Clock } from './tempo';

/** Nobody in an orchestra plays exactly on time. This is how many seconds off. */
const HUMAN = 0.012;
/** A voice joins the music this quickly, and leaves it this slowly. */
const JOIN_SECONDS = 2.5;
const LEAVE_SECONDS = 6;
/** Danger does not wait for anybody. */
const ALARM_SECONDS = 0.8;
/** New chords begin a bit early, while the old one fades. So there is no gap. */
const EARLY = 0.4;
/** What is left of a walking part while the player stands still. */
const STANDING = 0.3;
/** How loud the next voice can be heard next to the thing that will bring it. */
const HINT = 0.38;
/** One discovery is a fifth of a planet. A bit more, because of rounding. */
const ONE_DISCOVERY = 0.201;
/** After the last note a desk needs this long until nothing rings any more. */
const RING_OUT = 9;
/** Later than this and a note is left out instead of played too late. */
const TOO_LATE = 0.25;

const range = (value: number | readonly [number, number]): readonly [number, number] =>
  typeof value === 'number' ? [value, value] : value;

/** One player with their part of the sheet music, for one section of a piece. */
export class Desk {
  private readonly input: GainNode;
  /** Closed until the player has discovered enough. */
  private readonly gate: GainNode;
  private readonly leaveSeat: () => void;
  private readonly plan: PlannedNote[];
  private next = 0;
  private end: number;
  private readonly touch: Touch;
  /** How open the gate is, or will be in a moment. */
  private openness: number;
  /** Since when nobody can hear this desk. Infinity while it is part of the music. */
  private silentSince: number;

  constructor(
    private readonly studio: Studio,
    private readonly orchestra: Orchestra,
    outlets: MusicOutlets,
    private readonly part: Part,
    section: Section,
    piece: Piece,
    private readonly clock: Clock,
    private readonly start: number,
    mood: Mood,
  ) {
    const { context } = studio;
    this.plan = planPart(part, section, piece).sort((a, b) => a.beat - b.beat);
    this.end = start + clock(beatsOf(section, piece));

    const [quiet, loud] = range(part.gain);
    this.input = new GainNode(context, { gain: quiet });
    this.input.gain.setValueAtTime(quiet, start);
    this.input.gain.linearRampToValueAtTime(loud, this.end);
    this.openness = this.opennessFor(mood);
    this.gate = new GainNode(context, { gain: this.openness });
    this.silentSince = this.openness > 0 ? Infinity : -Infinity;
    const { play } = part;
    const chords = section.arrives ? TOGETHER : BLOOM;
    this.touch = play === 'chords' ? chords : play === 'bass' ? LOW : CLEAR;

    let last: AudioNode = this.input.connect(this.gate);
    if (part.tone !== undefined) {
      const [dark, bright] = range(part.tone);
      const tone = new BiquadFilterNode(context, { type: 'lowpass', frequency: dark, Q: 0.2 });
      tone.frequency.setValueAtTime(dark, start);
      tone.frequency.exponentialRampToValueAtTime(bright, this.end);
      last = last.connect(tone);
    }
    this.leaveSeat = takeSeat(last, 'on' in part ? part.on : part.play, outlets);
  }

  setMood(mood: Mood): void {
    const openness = this.opennessFor(mood);
    if (openness === this.openness) return;
    const now = this.studio.context.currentTime;
    this.silentSince = openness > 0 ? Infinity : Math.min(this.silentSince, now + LEAVE_SECONDS);
    const join = this.part.when === 'danger' ? ALARM_SECONDS : JOIN_SECONDS;
    glide(this.gate.gain, openness, now, openness > this.openness ? join : LEAVE_SECONDS);
    this.openness = openness;
  }

  /** The piece jumps somewhere else at this time. What sounds may ring out. */
  stopAt(time: number): void {
    this.next = this.plan.length;
    this.end = Math.min(this.end, time);
    const { gain } = this.gate;
    gain.setTargetAtTime(0, Math.max(time - 0.1, this.studio.context.currentTime), 0.12);
  }

  /** Plays everything that starts before `until`. Returns true when all is over. */
  tick(now: number, until: number): boolean {
    // A closed desk stays close to the present, so it can join in at any moment.
    const horizon = now > this.silentSince ? now : until;
    while (this.next < this.plan.length && this.timeOf(this.plan[this.next].beat) < horizon) {
      this.next += this.playFrom(this.next, now);
    }
    if (now < this.end + RING_OUT) return false;
    this.leaveSeat();
    return true;
  }

  private opennessFor({ discoveries, stones, isResting, isInDanger, pace, hint }: Mood): number {
    const { from = 0, when, walks } = this.part;
    if (when === 'resting' && !isResting) return 0;
    if (when === 'chorus' && stones < 1) return 0;
    if (when === 'danger' && !isInDanger) return 0;
    const missing = from - discoveries;
    if (missing > ONE_DISCOVERY) return 0;
    const loudness = walks ? STANDING + (1 - STANDING) * pace : 1;
    return missing > 0.001 ? loudness * HINT * hint : loudness;
  }

  private timeOf(beat: number): number {
    return this.start + this.clock(beat);
  }

  /** Returns how many notes were used up. */
  private playFrom(index: number, now: number): number {
    const { part, plan } = this;
    const note = plan[index];
    const at = this.timeOf(note.beat);
    if (part.play === 'solo') {
      const phrase = phraseFrom(plan, index);
      if (at >= now && now <= this.silentSince) {
        const sung = phrase.map(({ key, beat, beats, force }) => {
          const start = this.timeOf(beat);
          return { key, at: start, seconds: this.timeOf(beat + beats) - start, force };
        });
        playPhrase(this.studio, this.input, part.on, sung);
      }
      return phrase.length;
    }
    // Notes behind a closed gate would only keep the computer busy.
    if (at < now - TOO_LATE || now > this.silentSince) return 1;
    const end = this.timeOf(note.beat + note.beats);
    if (part.play === 'drum') this.beatDrum(at, note.force);
    else if (part.play === 'surge') this.surge(at, end - at);
    else {
      const isBlooming = this.touch === BLOOM && note.beat > 0;
      const begin = at + Math.random() * HUMAN - (isBlooming ? EARLY : 0);
      this.play(part, note, Math.max(now, begin), end);
    }
    return 1;
  }

  private play(part: Part & { on: Instrument }, { key, force }: PlannedNote, at: number, end: number): void {
    playNote(this.orchestra, this.input, { on: part.on, key, at, end, force, touch: this.touch });
  }

  /** So deep that you feel it more than you hear it. */
  private beatDrum(at: number, force: number): void {
    const { context } = this.studio;
    const skin = new OscillatorNode(context, { frequency: 92 });
    skin.frequency.setValueAtTime(92, at);
    skin.frequency.exponentialRampToValueAtTime(46, at + 0.22);
    const volume = new GainNode(context, { gain: 0 });
    volume.gain.setValueAtTime(0, at);
    volume.gain.linearRampToValueAtTime(force, at + 0.008);
    volume.gain.setTargetAtTime(0, at + 0.03, 0.2);
    skin.connect(volume).connect(this.input);
    skin.start(at);
    skin.stop(at + 1.6);
  }

  /** Like a wave rolling toward a beach. It gets brighter as it comes closer. */
  private surge(at: number, seconds: number): void {
    const { context } = this.studio;
    const breaks = at + seconds;
    const over = breaks + 3.5;
    const air = new AudioBufferSourceNode(context, { buffer: this.studio.noise('pink'), loop: true });
    const color = new BiquadFilterNode(context, { type: 'bandpass', frequency: 500, Q: 0.5 });
    color.frequency.setValueAtTime(500, at);
    color.frequency.exponentialRampToValueAtTime(5200, breaks);
    color.frequency.exponentialRampToValueAtTime(900, over);
    const volume = new GainNode(context, { gain: 0 });
    volume.gain.setValueAtTime(0.001, at);
    volume.gain.exponentialRampToValueAtTime(1, breaks);
    volume.gain.setTargetAtTime(0, breaks, 0.7);
    air.connect(color).connect(volume).connect(this.input);
    air.start(at, Math.random() * 10);
    air.stop(over);
  }
}

/** The notes that follow each other without a rest, starting with this one. */
function phraseFrom(plan: readonly PlannedNote[], index: number): PlannedNote[] {
  const phrase = [plan[index]];
  for (const note of plan.slice(index + 1)) {
    const last = phrase[phrase.length - 1];
    if (note.beat - (last.beat + last.beats) > 0.01) break;
    phrase.push(note);
  }
  return phrase;
}
