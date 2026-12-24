import { Random } from './random';

/**
 * Smooth randomness, like soft hills seen from above. Plain random numbers look
 * like static on a TV. This looks like clouds, waves and layers of rock.
 */
export class Noise {
  /** The numbers 0 to 255 in a random order, written twice in a row. */
  private readonly order = new Uint8Array(512);

  constructor(seed: number | string) {
    const random = new Random(seed);
    const numbers = Array.from({ length: 256 }, (_, i) => i);
    for (let i = 255; i > 0; i--) {
      const j = Math.floor(random.next() * (i + 1));
      [numbers[i], numbers[j]] = [numbers[j], numbers[i]];
    }
    for (let i = 0; i < 512; i++) this.order[i] = numbers[i & 255];
  }

  /** About -1 to 1. The hills are roughly one unit wide. */
  at(x: number, y = 0): number {
    const left = Math.floor(x);
    const top = Math.floor(y);
    const fx = x - left;
    const fy = y - top;
    const u = fx * fx * fx * (fx * (fx * 6 - 15) + 10);
    const v = fy * fy * fy * (fy * (fy * 6 - 15) + 10);
    const a = this.order[left & 255] + (top & 255);
    const b = this.order[(left + 1) & 255] + (top & 255);
    const upper = mix(this.push(a, fx, fy), this.push(b, fx - 1, fy), u);
    const lower = mix(this.push(a + 1, fx, fy - 1), this.push(b + 1, fx - 1, fy - 1), u);
    return mix(upper, lower, v) * 1.5;
  }

  /** Big hills with smaller hills on top of them. */
  layered(x: number, y: number, layers: number): number {
    let sum = 0;
    let size = 1;
    let total = 0;
    for (let i = 0; i < layers; i++) {
      sum += this.at(x / size + i * 17.3, y / size - i * 9.1) * size;
      total += size;
      size /= 2;
    }
    return sum / total;
  }

  private push(index: number, x: number, y: number): number {
    const direction = this.order[index & 511] & 7;
    const u = direction < 4 ? x : y;
    const v = direction < 4 ? y : x;
    return ((direction & 1) === 0 ? u : -u) + ((direction & 2) === 0 ? v : -v) * 0.5;
  }
}

function mix(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}
