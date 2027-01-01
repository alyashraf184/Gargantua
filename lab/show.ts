import { NO_KEYS, type Keys } from './run';

/** One finger movement of the robot. It always runs to the right, so only the other keys are written down. */
export interface Finger {
  tick: number;
  key: 'jump' | 'flip' | 'dash' | 'wait';
}

/** Presses the keys of a robot again, at exactly the same moments. */
export class Show {
  private tick = 0;
  private index = 0;
  private holdFor = 0;

  constructor(private readonly fingers: readonly Finger[]) {}

  next(): Keys {
    const now = new Set<Finger['key']>();
    while (this.fingers[this.index]?.tick === this.tick) now.add(this.fingers[this.index++].key);
    if (now.has('jump')) this.holdFor = 54;
    this.tick++;
    this.holdFor--;
    return { ...NO_KEYS, right: true, jump: this.holdFor >= 0, jumps: now.has('jump'), flips: now.has('flip'), dashes: now.has('dash') };
  }
}
