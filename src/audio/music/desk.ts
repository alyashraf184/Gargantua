import type { Instrument } from '../workshop/craft';
import type { Studio } from '../studio';
import { glide } from '../voice';
import type { Orchestra } from './orchestra';
import { playPhrase } from './soloist';
import { beatsOf, planPart, type Part, type Piece, type PlannedNote, type Section, type Soloist } from './score';

/** Where the sound of a desk goes: straight ahead, into the hall, and to the echo. */
export interface MusicOutlets {
  dry: AudioNode;
  hall: AudioNode;
  echo: AudioNode;
}

/** Where a player sits. More hall means farther away. */
interface Seat {
  dry: number;
  hall: number;
  echo?: number;
  /** -1 is left, 1 is right. */
  pan?: number;
  /** Takes away everything below this pitch. Two basses at once would be mud. */
  cutBelow?: number;
}

const SEATS: Readonly<Record<Instrument | Soloist | 'drum' | 'surge', Seat>> = {
  strings: { dry: 0.62, hall: 0.55, cutBelow: 150 },
  choir: { dry: 0.34, hall: 0.85, cutBelow: 170 },
  halo: { dry: 0.5, hall: 0.6, cutBelow: 150 },
  basses: { dry: 0.9, hall: 0.14 },
  piano: { dry: 0.72, hall: 0.42, echo: 0.14, pan: 0.08, cutBelow: 80 },
  harp: { dry: 0.5, hall: 0.4, echo: 0.34, pan: -0.22, cutBelow: 90 },
  kalimba: { dry: 0.62, hall: 0.36, echo: 0.36, pan: 0.2, cutBelow: 120 },
  bells: { dry: 0.34, hall: 0.7, echo: 0.36, cutBelow: 250 },
  voice: { dry: 0.42, hall: 0.8, echo: 0.2, cutBelow: 180 },
  cello: { dry: 0.72, hall: 0.5, echo: 0.08, pan: -0.1, cutBelow: 60 },
  drum: { dry: 0.75, hall: 0.35 },
  surge: { dry: 0.5, hall: 0.6 },
};

/** How a note begins and ends, in seconds. Chords bloom, tunes are clearer. */
const BLOOM = { attack: 1.5, release: 2.6 };
const CLEAR = { attack: 0.16, release: 0.9 };
const LOW = { attack: 0.35, release: 1.6 };
/** Struck notes begin by themselves. After their length they are gently damped. */
const DAMP = 1.8;

/** Nobody in an orchestra plays exactly on time. This is how many seconds off. */
const HUMAN = 0.012;
/** A new voice joins the music this slowly. */
const JOIN_SECONDS = 4;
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
  private readonly outputs: AudioNode[] = [];
  private readonly plan: PlannedNote[];
  private next = 0;
  private readonly end: number;

  constructor(
    private readonly studio: Studio,
    private readonly orchestra: Orchestra,
    outlets: MusicOutlets,
    private readonly part: Part,
    section: Section,
    private readonly piece: Piece,
    private readonly start: number,
    discoveries: number,
  ) {
    const { context } = studio;
    this.plan = planPart(part, section, piece).sort((a, b) => a.beat - b.beat);
    this.end = start + beatsOf(section, piece) * piece.beatSeconds;

    const seat = SEATS['on' in part ? part.on : part.play];
    const [quiet, loud] = range(part.gain);
    this.input = new GainNode(context, { gain: quiet });
    this.input.gain.setValueAtTime(quiet, start);
    this.input.gain.linearRampToValueAtTime(loud, this.end);
    this.gate = new GainNode(context, { gain: this.isWelcome(discoveries) ? 1 : 0 });

    let last: AudioNode = this.input.connect(this.gate);
    if (part.tone !== undefined) {
      const [dark, bright] = range(part.tone);
      const tone = new BiquadFilterNode(context, { type: 'lowpass', frequency: dark, Q: 0.2 });
      tone.frequency.setValueAtTime(dark, start);
      tone.frequency.exponentialRampToValueAtTime(bright, this.end);
      last = last.connect(tone);
    }
    if (seat.cutBelow !== undefined) {
      last = last.connect(
        new BiquadFilterNode(context, { type: 'highpass', frequency: seat.cutBelow, Q: 0.5 }),
      );
    }
    if (seat.pan !== undefined) {
      last = last.connect(new StereoPannerNode(context, { pan: seat.pan }));
    }
    const send = (outlet: AudioNode, amount: number): void => {
      if (amount === 0) return;
      const gain = new GainNode(context, { gain: amount });
      last.connect(gain).connect(outlet);
      this.outputs.push(gain);
    };
    send(outlets.dry, seat.dry);
    send(outlets.hall, seat.hall);
    send(outlets.echo, seat.echo ?? 0);
  }

  setDiscoveries(share: number): void {
    const gain = this.isWelcome(share) ? 1 : 0;
    glide(this.gate.gain, gain, this.studio.context.currentTime, JOIN_SECONDS);
  }

  /** Plays everything that starts before `until`. Returns true when all is over. */
  tick(now: number, until: number): boolean {
    while (this.next < this.plan.length && this.timeOf(this.plan[this.next]) < until) {
      this.next += this.playFrom(this.next, now);
    }
    if (now < this.end + RING_OUT) return false;
    for (const output of this.outputs) output.disconnect();
    return true;
  }

  private isWelcome(discoveries: number): boolean {
    return discoveries >= (this.part.from ?? 0) - 0.001;
  }

  private timeOf({ beat }: PlannedNote): number {
    return this.start + beat * this.piece.beatSeconds;
  }

  /** Returns how many notes were used up. */
  private playFrom(index: number, now: number): number {
    const { part, plan, piece } = this;
    const note = plan[index];
    const at = this.timeOf(note);
    if (part.play === 'solo') {
      const phrase = phraseFrom(plan, index);
      if (at >= now) {
        const sung = phrase.map(({ key, beats, ...it }) => ({
          key,
          at: this.timeOf({ key, beats, ...it }),
          seconds: beats * piece.beatSeconds,
        }));
        playPhrase(this.studio, this.input, part.on, sung);
      }
      return phrase.length;
    }
    if (at < now - TOO_LATE) return 1;
    if (part.play === 'drum') this.beatDrum(at, note.force);
    else if (part.play === 'surge') this.surge(at, note.beats * piece.beatSeconds);
    else this.playNote(part, note, Math.max(now, at + Math.random() * HUMAN));
    return 1;
  }

  private playNote(part: Part & { on: Instrument }, note: PlannedNote, at: number): void {
    const { context } = this.studio;
    const ready = this.orchestra.note(part.on, note.key);
    if (!ready) return;
    const { buffer, speed, loop } = ready;
    const source = new AudioBufferSourceNode(context, { buffer, playbackRate: speed });
    const volume = new GainNode(context, { gain: note.force });
    source.connect(volume).connect(this.input);
    const end = at + note.beats * this.piece.beatSeconds;

    if (!loop) {
      volume.gain.setTargetAtTime(0, end + DAMP * 0.4, DAMP / 3);
      source.start(at);
      source.stop(end + DAMP * 2.4);
      return;
    }
    const { attack, release } = part.play === 'chords' ? BLOOM : part.play === 'bass' ? LOW : CLEAR;
    source.loop = true;
    source.loopStart = loop.start;
    source.loopEnd = loop.end;
    volume.gain.setValueAtTime(0, at);
    volume.gain.linearRampToValueAtTime(note.force, at + Math.min(attack, end - at));
    volume.gain.setTargetAtTime(0, end, release / 4);
    // Starting anywhere in the loop means that no two notes tremble alike.
    source.start(at, Math.random() * loop.end);
    source.stop(end + release * 1.7);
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
