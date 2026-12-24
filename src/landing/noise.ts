import { Random } from '../art/random';

const SIZE = 256;

/**
 * Smooth randomness with bolder steps than the one in src/art/noise.ts, for land
 * seen from far above. Think of a table of random heights with soft slopes drawn
 * between them. Results run from -1 to 1.
 */
export class Noise {
  private readonly table = new Float32Array(SIZE * SIZE);

  constructor(seed: number) {
    const random = new Random(seed);
    for (let i = 0; i < this.table.length; i++) this.table[i] = random.between(-1, 1);
  }

  at(x: number, y = 0): number {
    const column = Math.floor(x);
    const row = Math.floor(y);
    const acrossX = soften(x - column);
    const acrossY = soften(y - row);
    const top = this.cell(column, row) * (1 - acrossX) + this.cell(column + 1, row) * acrossX;
    const bottom = this.cell(column, row + 1) * (1 - acrossX) + this.cell(column + 1, row + 1) * acrossX;
    return top * (1 - acrossY) + bottom * acrossY;
  }

  private cell(column: number, row: number): number {
    return this.table[(row & (SIZE - 1)) * SIZE + (column & (SIZE - 1))] ?? 0;
  }
}

function soften(t: number): number {
  return t * t * (3 - 2 * t);
}
