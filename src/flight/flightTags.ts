import { VIEW } from '../config/tuning';
import { COMET, JELLY } from '../config/flightTuning';
import { systemOf } from '../data/planets';
import type { Planet, Tag } from '../data/types';
import type { FlightRun } from '../logic/flight/flightRun';
import type { Rock } from '../logic/flight/rockField';
import type { WorldLabel } from '../ui/worldLabels';
import type { FlightPicture } from './flightPicture';
import { FLIGHT_LOOKS } from './looks';

/** A rock gets the name tag while it is in this part of the picture, and keeps it a bit longer. */
const NAMED = { from: 420, to: 1_120, best: 820, until: 130, top: 120, bottom: 620 } as const;
/** Smaller than this, the planet is only a dot. */
const PLANET_FROM = 9;

/** The name tags of a flight, for Reality View. */
export class FlightTags {
  /** One rock stands for all of them. More name tags would only be in the way. */
  private named: Rock | undefined;

  constructor(private readonly planet: Planet) {}

  labels(run: FlightRun, { sky, ship, scrollX }: FlightPicture): WorldLabel[] {
    const labels: WorldLabel[] = [];
    const add = (id: string, text: string, tag: Tag, x: number, y: number): void => {
      if (x > 0 && x < VIEW.width && y > 0 && y < VIEW.height) labels.push({ id, text, tag, x, y });
    };
    const { planet } = this;
    const isBursting = run.flares.stage !== 'quiet';
    const star = sky.spot();
    add('star', isBursting ? 'A real flare' : systemOf(planet).name, 'measured', star.x, star.y - star.radius);
    const goal = sky.planetSpot();
    if (goal.radius > PLANET_FROM) add('planet', planet.name, 'measured', goal.x, goal.y - goal.radius);

    // Below the ship, where it can never cover it.
    add('ship', 'Your ship', 'imagined', ship.x, ship.y + 98);
    const left = scrollX - run.distance;
    run.comets.flying.forEach(({ x, y, hasStarted }, i) => {
      if (hasStarted) add(`comet-${i}`, 'Comet', 'imagined', x - left, y - COMET.radius);
    });
    run.jellies.swimming.forEach(({ x, y }, i) => add(`jelly-${i}`, 'Space jelly', 'imagined', x - left, y - JELLY.radius));
    run.course.streams.forEach(({ from, to }, i) => add(`stream-${i}`, 'Star wind', 'imagined', (from + to) / 2 - scrollX, 170));
    const stone = run.course.beacons.findIndex(({ x }) => x > scrollX && x < scrollX + VIEW.width);
    if (stone >= 0) add('stone', 'Singing stone', 'imagined', run.course.beacons[stone].x - scrollX, 200);
    const rock = this.rockWithTag(run, scrollX);
    if (rock) {
      const { rockName } = FLIGHT_LOOKS[planet.terrain];
      add('rock', rockName, 'imagined', rock.x - scrollX, rock.y - rock.plan.radius);
    }
    return labels;
  }

  private rockWithTag({ rocks }: FlightRun, scrollX: number): Rock | undefined {
    const { named } = this;
    if (named && !named.isBroken && named.x - scrollX > NAMED.until && named.x - scrollX < VIEW.width) return named;
    this.named = undefined;
    let best = Infinity;
    for (const rock of rocks.near) {
      const x = rock.x - scrollX;
      const isGood = rock.plan.size !== 'small' && x > NAMED.from && x < NAMED.to;
      if (!isGood || rock.isBroken || rock.y < NAMED.top || rock.y > NAMED.bottom) continue;
      const distance = Math.abs(x - NAMED.best);
      if (distance >= best) continue;
      best = distance;
      this.named = rock;
    }
    return this.named;
  }
}
