/**
 * Holding a key fills a ring. When the ring is full, something happens.
 *
 * Scanning and boarding the ship both work like this. Letting go early is never
 * punished: the ring just empties again.
 */
export class HoldToAct<Goal> {
  /** What the ring belongs to, or undefined if there is nothing to show. */
  goal: Goal | undefined;
  /** 0 is empty, 1 is full. */
  progress = 0;
  /** After success the key must be let go before it works again. */
  private mustLetGo = false;

  /** @param emptySeconds how long a full ring takes to empty. */
  constructor(private readonly emptySeconds: number) {}

  /** Something interrupted the player. The ring is empty at once. */
  interrupt(): void {
    this.goal = undefined;
    this.progress = 0;
  }

  /**
   * @param nearby what the player could act on from here
   * @param fillSeconds how long the key must be held for it
   * @returns the goal at the moment its ring is full
   */
  update(
    seconds: number,
    nearby: Goal | undefined,
    fillSeconds: number,
    isHeld: boolean,
  ): Goal | undefined {
    if (!isHeld) this.mustLetGo = false;
    const isActing = isHeld && !this.mustLetGo && nearby !== undefined;

    if (isActing && nearby !== this.goal) {
      this.goal = nearby;
      this.progress = 0;
    }
    if (isActing) {
      this.progress = Math.min(1, this.progress + seconds / fillSeconds);
    } else {
      this.progress = Math.max(0, this.progress - seconds / this.emptySeconds);
    }

    if (this.progress === 0) this.goal = undefined;
    if (this.progress < 1) return undefined;

    const finished = this.goal;
    this.goal = undefined;
    this.progress = 0;
    this.mustLetGo = true;
    return finished;
  }
}
