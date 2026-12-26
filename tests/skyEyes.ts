import { BODY, GLASS, GUARDIAN } from '../src/config/adventureTuning';
import type { AdventureRun } from '../src/logic/adventure/adventureRun';
import { grainsOf, type GlassLine } from '../src/logic/adventure/glassStorm';
import type { Terrain } from '../src/logic/terrain';
import type { Walker } from '../src/logic/walker';
import type { Direction } from './heroBrain';

/** A bit more room than it really needs. */
const ROOM = 16;
/** It looks this far up and down for a better height. */
const LOOKS = 170;
const STEP = 10;

/** How the robot player gets out of the way of everything that shoots through a sky without ground. */
export class SkyEyes {
  constructor(
    private readonly walker: Walker,
    private readonly run: AdventureRun,
    private readonly terrain: Terrain,
    private readonly reaction: number,
  ) {}

  /** Up (-1) or down (1) to a height where nothing hits it. 0 if it is fine right here. */
  get wayOut(): Direction {
    const { y, standingOn } = this.walker;
    const lanes = this.lanes;
    if (lanes.every((lane) => !isIn(lane, y))) return 0;
    let best = { way: 0, cost: Infinity };
    // Whoever stands on something can only go up.
    for (let way = -LOOKS; way <= (standingOn === null ? LOOKS : 0); way += STEP) {
      const hits = lanes.filter((lane) => isIn(lane, y + way)).length;
      const cost = Math.abs(way) / 100 + hits * 10 + (this.isFree(way) ? 0 : 50);
      if (cost < best.cost) best = { way, cost };
    }
    return Math.sign(best.way) as Direction;
  }

  /** Will a line of glass be here when somebody comes to this spot after some seconds? */
  seesHit({ x, y }: Pick<Walker, 'x' | 'y'>, after: number): boolean {
    return this.noticedLines.some((line) => {
      const { head, tail } = grainsOf({ ...line, left: line.left - after });
      const isHere = head > x - ROOM && tail < x + ROOM && line.to > x - ROOM;
      return isHere && isIn({ from: line.y - GLASS.thickness, to: line.y + GLASS.thickness }, y);
    });
  }

  /** Every line that the robot has already noticed. */
  private get noticedLines(): readonly GlassLine[] {
    return (this.run.glass?.lines ?? []).filter(({ left }) => left < GLASS.signSeconds - this.reaction);
  }

  /** Every height at which something flies past in a moment. */
  private get lanes(): { from: number; to: number }[] {
    const { x } = this.walker;
    const { guardian } = this.run;
    const lines = this.noticedLines
      .filter((line) => line.to > x - 40 && grainsOf(line).tail < x + 40)
      .map((line) => ({ from: line.y - GLASS.thickness, to: line.y + GLASS.thickness }));
    if (!guardian || guardian.lane === undefined) return lines;
    const lockedFor = guardian.since - GUARDIAN.stalkSeconds + GUARDIAN.lockSeconds;
    const hasNoticed = guardian.mood === 'dashing' || lockedFor > this.reaction;
    const { lane } = guardian;
    return hasNoticed ? [...lines, { from: lane - GUARDIAN.dashThickness, to: lane + GUARDIAN.dashThickness }] : lines;
  }

  /** Is there nothing in the way up or down, and is it not too hot there? */
  private isFree(way: number): boolean {
    const { x, y } = this.walker;
    const { sky, blocks } = this.terrain;
    if (!sky || y + way < sky.top || y + way > sky.hot) return false;
    const [top, bottom] = [Math.min(y, y + way) - BODY.height, Math.max(y, y + way)];
    return blocks.every((it) => x <= it.x - BODY.halfWidth || x >= it.x + it.width + BODY.halfWidth || bottom <= it.y || top >= it.y + it.height);
  }
}

const isIn = ({ from, to }: { from: number; to: number }, y: number): boolean =>
  to > y - BODY.height - ROOM && from < y + ROOM;
