import type { Mood } from '../gameAudio';
import type { Studio } from '../studio';
import { Concert } from './concert';
import type { Orchestra } from './orchestra';
import type { Occasion } from './replies';
import type { Piece } from './score';

/** So quick that the ear hears it together with the wave of light, and still without a click. */
const SWITCH_SECONDS = 0.09;

interface Version {
  concert: Concert;
  /** Closed while the other version can be heard. */
  gates: readonly GainNode[];
}

/**
 * A piece, and maybe a second version of it for Reality View. Both have the same clock and
 * play at the same time, so a switch only decides which of them you hear.
 */
export class Duet {
  private readonly dream: Version;
  private readonly truth: Version | undefined;
  private isTruth = false;
  private isLeaving = false;

  constructor(
    private readonly studio: Studio,
    private readonly orchestra: Orchestra,
    outlets: { dry: AudioNode; hall: AudioNode },
    { piece, truth }: { piece: Piece; truth?: Piece | undefined },
    from: number,
    loudness: number,
    mood: Mood,
    fadeSeconds: number,
  ) {
    const version = (it: Piece, isOpen: boolean): Version => {
      const gate = (target: AudioNode): GainNode => {
        const gain = new GainNode(studio.context, { gain: Number(isOpen) });
        gain.connect(target);
        return gain;
      };
      const [dry, hall] = [gate(outlets.dry), gate(outlets.hall)];
      return { concert: new Concert(studio, orchestra, { dry, hall }, it, from, loudness, mood, fadeSeconds), gates: [dry, hall] };
    };
    this.dream = version(piece, true);
    this.truth = truth && version(truth, false);
  }

  get piece(): Piece {
    return this.dream.concert.piece;
  }

  get section(): number {
    return this.dream.concert.section;
  }

  get hasTruth(): boolean {
    return this.truth !== undefined;
  }

  setTruth(isOn: boolean): void {
    if (!this.truth || isOn === this.isTruth) return;
    this.isTruth = isOn;
    const now = this.studio.context.currentTime;
    for (const { gain } of this.dream.gates) gain.setTargetAtTime(Number(!isOn), now, SWITCH_SECONDS);
    for (const { gain } of this.truth.gates) gain.setTargetAtTime(Number(isOn), now, SWITCH_SECONDS);
  }

  setLevel(level: number, fadeSeconds: number): void {
    for (const { concert } of this.versions) concert.setLevel(level, fadeSeconds);
  }

  setMood(mood: Mood): void {
    for (const { concert } of this.versions) concert.setMood(mood);
  }

  /** @returns false if there is no music that could answer */
  answer(occasion: Occasion, voice: number): boolean {
    return this.heard.concert.answer(occasion, voice);
  }

  ladder(): readonly number[] | undefined {
    return this.heard.concert.ladder();
  }

  arrive(): void {
    for (const { concert } of this.versions) concert.arrive();
  }

  leave(fadeSeconds: number): void {
    this.isLeaving = true;
    for (const { concert } of this.versions) concert.leave(fadeSeconds);
  }

  /** Returns true when all of it has gone and can be forgotten. */
  tick(now: number): boolean {
    // They have to begin in the same moment, so the first one waits for the second one.
    const isReady = this.versions.every(({ concert }) => this.orchestra.isReady(concert.piece));
    if (!isReady && !this.isLeaving) return false;
    const gone = this.versions.map(({ concert }) => concert.tick(now));
    if (!gone.every(Boolean)) return false;
    for (const { gates } of this.versions) for (const gate of gates) gate.disconnect();
    return true;
  }

  private get versions(): readonly Version[] {
    return this.truth ? [this.dream, this.truth] : [this.dream];
  }

  private get heard(): Version {
    return this.isTruth && this.truth ? this.truth : this.dream;
  }
}
