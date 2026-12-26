import { BRITTLE } from '../../config/adventureTuning';
import type { Ledge } from '../../data/types';
import type { Terrain } from '../terrain';
import type { Part, Tick } from './events';

/** One thin platform. */
export interface Slab {
  readonly ledge: Ledge;
  /** Seconds since somebody stepped on it. Undefined while it is whole. */
  crackingFor: number | undefined;
  /** Seconds since it fell. Undefined while it is there. */
  goneFor: number | undefined;
}

/**
 * Thin ice or crust. It cracks under your boots, falls, and grows back. It is
 * imagined, so in Reality View there is nothing to stand on.
 */
export class Brittle implements Part {
  readonly slabs: readonly Slab[];

  /** @param first the number of its first ledge in the terrain */
  constructor(
    ledges: readonly Ledge[],
    private readonly terrain: Terrain,
    private readonly first: number,
  ) {
    this.slabs = ledges.map((ledge) => ({ ledge, crackingFor: undefined, goneFor: undefined }));
  }

  step({ seconds, walker, isHonest, tell }: Tick): void {
    this.slabs.forEach((slab, index) => {
      const { x, y, width } = slab.ledge;
      const isStoodOn = walker.standingOn === this.first + index;
      const what = age(slab, isStoodOn, seconds);
      if (what) tell({ kind: 'brittle', what, x: x + width / 2, y });
      this.show(index, slab.goneFor === undefined && !isHonest);
    });
  }

  reset(): void {
    this.slabs.forEach((slab, index) => {
      slab.crackingFor = undefined;
      slab.goneFor = undefined;
      this.show(index, true);
    });
  }

  private show(index: number, isThere: boolean): void {
    const { goneLedges } = this.terrain;
    if (isThere) goneLedges.delete(this.first + index);
    else goneLedges.add(this.first + index);
  }
}

/** Whole, cracking, gone, and whole again. @returns what happened to it just now */
function age(slab: Slab, isStoodOn: boolean, seconds: number): 'cracks' | 'breaks' | undefined {
  if (slab.goneFor !== undefined) {
    slab.goneFor += seconds;
    if (slab.goneFor >= BRITTLE.goneSeconds) slab.goneFor = undefined;
    return undefined;
  }
  if (slab.crackingFor === undefined) {
    if (!isStoodOn) return undefined;
    slab.crackingFor = 0;
    return 'cracks';
  }
  slab.crackingFor += seconds;
  if (slab.crackingFor < BRITTLE.holdSeconds) return undefined;
  slab.crackingFor = undefined;
  slab.goneFor = 0;
  return 'breaks';
}
