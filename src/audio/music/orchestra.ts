import type { Delivery, Instrument, Order } from '../workshop/craft';
import { isHeld } from '../workshop/craft';
import { SAMPLE_RATE } from '../workshop/sample';
import { replyKeysOf } from './replies';
import { keysOf, type Piece } from './score';

/** A finished note of an instrument, ready to be played. */
export interface ReadyNote {
  buffer: AudioBuffer;
  /** How much faster or slower to play it, to reach the exact pitch. */
  speed: number;
  /** For notes that can be held as long as you like. */
  loop?: { start: number; end: number };
}

/**
 * Only every fourth key is really made. The keys next to it are the same sound,
 * played a tiny bit faster or slower. That saves three quarters of the memory.
 */
const KEYS_APART = 4;
const nearestMade = (key: number): number => Math.round(key / KEYS_APART) * KEYS_APART;

const nameOf = (instrument: Instrument, key: number): string => `${instrument} ${key}`;

/** All instruments of the game. They are made in the workshop, one note at a time. */
export class Orchestra {
  private readonly notes = new Map<string, { buffer: AudioBuffer; loop: ReadyNote['loop'] }>();
  private readonly ordered = new Set<string>();
  /** What each piece is still waiting for. */
  private readonly missing = new Map<Piece, Set<string>>();
  private readonly workshop: Worker | null;
  private onHall: ((hall: AudioBuffer) => void) | null = null;

  constructor() {
    this.workshop = openWorkshop();
    this.workshop?.addEventListener('message', ({ data }: MessageEvent<Delivery>) => {
      this.receive(data);
    });
  }

  /** Orders every note a piece needs. Asking twice for the same is free. */
  prepare(piece: Piece): void {
    if (this.missing.has(piece)) return;
    const missing = new Set<string>();
    this.missing.set(piece, missing);
    for (const section of piece.sections) {
      for (const part of section.parts) {
        if (!('on' in part) || part.play === 'solo') continue;
        for (const key of keysOf(part, section, piece)) this.orderNote(part.on, key, missing);
      }
    }
    if (!piece.answers) return;
    for (const { on, key } of replyKeysOf(piece)) this.orderNote(on, key, missing);
  }

  isReady(piece: Piece): boolean {
    return this.missing.get(piece)?.size === 0;
  }

  /** @param onReady gets the finished hall, a moment later. */
  orderHall(sampleRate: number, onReady: (hall: AudioBuffer) => void): void {
    this.onHall = onReady;
    this.order({ make: 'hall', sampleRate });
  }

  note(instrument: Instrument, key: number): ReadyNote | undefined {
    const made = nearestMade(key);
    const note = this.notes.get(nameOf(instrument, made));
    if (!note) return undefined;
    const ready: ReadyNote = { buffer: note.buffer, speed: 2 ** ((key - made) / 12) };
    if (isHeld(instrument)) ready.loop = note.loop;
    return ready;
  }

  private orderNote(instrument: Instrument, key: number, missing: Set<string>): void {
    const made = nearestMade(key);
    const name = nameOf(instrument, made);
    if (!this.notes.has(name)) missing.add(name);
    if (this.ordered.has(name)) return;
    this.ordered.add(name);
    this.order({ make: 'note', instrument, key: made });
  }

  private order(order: Order): void {
    this.workshop?.postMessage(order);
  }

  private receive({ order, sample }: Delivery): void {
    const { left, right, loop } = sample;
    const sampleRate = order.make === 'hall' ? order.sampleRate : SAMPLE_RATE;
    const buffer = new AudioBuffer({ length: left.length, numberOfChannels: 2, sampleRate });
    buffer.copyToChannel(left, 0);
    buffer.copyToChannel(right, 1);
    if (order.make === 'hall') {
      this.onHall?.(buffer);
      return;
    }
    const name = nameOf(order.instrument, order.key);
    this.notes.set(name, { buffer, loop });
    for (const missing of this.missing.values()) missing.delete(name);
  }
}

function openWorkshop(): Worker | null {
  try {
    // Vite looks for exactly this line to find the worker, so keep it in one piece.
    return new Worker(new URL('../workshop/workshop.worker.ts', import.meta.url), { type: 'module' });
  } catch {
    // No worker, no orchestra. The game is quieter then, but it still works.
    return null;
  }
}
