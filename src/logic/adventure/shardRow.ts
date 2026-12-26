/** Shards that follow each other this quickly make a row, and a row is this long at most. */
const ROW = { seconds: 2.5, longest: 6 };

/** Finding one shard after the other sounds higher and higher. */
export class ShardRow {
  private length = 0;
  private age = Infinity;

  /** Call every frame. */
  step(seconds: number): void {
    this.age += seconds;
  }

  /** Another shard! @returns how high it sounds, from 0 to 1 */
  next(): number {
    this.length = this.age < ROW.seconds ? this.length + 1 : 0;
    this.age = 0;
    return Math.min(1, this.length / ROW.longest);
  }
}
