import type { Planet } from '../../data/types';
import { VIEW } from '../../config/tuning';
import { Actor, type ActorName, type Habit } from '../actors';
import { rgb } from '../color';
import type { ArtKit, Living, Moment } from '../kit';
import { ridgesOf } from '../ridges';

/**
 * Giants, far away. They stroll over the hills on the horizon and have their own lives.
 * Nobody can reach them. But if you send out a pulse, they notice it.
 */
interface FarRole {
  who: ActorName;
  /** On which row of hills. 0 is the farthest one. */
  ridge: number;
  /** Where on that row, from 0 to 1. */
  at: number;
  size: number;
  habit?: Habit;
  /** How far it strolls to both sides, in pixels. */
  range?: number;
  tempo?: number;
  /** Above the hills instead of on them, in pixels. Then it flies across the whole sky. */
  flies?: number;
  /** For whoever only hangs around in the water or in the air. */
  hovers?: number;
}

/** The color of the air in front of the hills, how much of it there is, and who lives there. */
const HORIZONS: Readonly<Record<Planet['terrain'], { air: string; share: number; roles: readonly FarRole[] }>> = {
  twilight: {
    air: '#c06a5e',
    share: 0.68,
    roles: [
      { who: 'wishling', ridge: 1, at: 0.2, size: 1.45, range: 90, tempo: 0.28 },
      { who: 'wishling', ridge: 1, at: 0.235, size: 0.8, range: 90, tempo: 0.36 },
      { who: 'wishling', ridge: 2, at: 0.56, size: 1.5, range: 110, tempo: 0.24 },
      { who: 'wishling', ridge: 1, at: 0.78, size: 1.3, range: 90, tempo: 0.3 },
    ],
  },
  ice: {
    air: '#5c74b4',
    share: 0.5,
    roles: [
      { who: 'turtle', ridge: 2, at: 0.24, size: 0.95, range: 80, tempo: 0.4 },
      { who: 'turtle', ridge: 2, at: 0.31, size: 0.42, range: 70, tempo: 0.55 },
      { who: 'turtle', ridge: 2, at: 0.62, size: 0.8, range: 90, tempo: 0.35 },
      { who: 'turtle', ridge: 2, at: 0.88, size: 0.9, range: 80, tempo: 0.4 },
    ],
  },
  storm: {
    air: '#7fb4a8',
    share: 0.52,
    roles: [
      { who: 'tumbler', ridge: 2, at: 0.5, size: 1.9, habit: 'rolls' },
      { who: 'tumbler', ridge: 2, at: 0.57, size: 1.2, habit: 'rolls' },
      { who: 'tumbler', ridge: 2, at: 0.2, size: 1.5, habit: 'rolls' },
      { who: 'tumbler', ridge: 1, at: 0.85, size: 1.7, habit: 'rolls' },
    ],
  },
  deep: {
    air: '#1d5478',
    share: 0.45,
    roles: [
      { who: 'lantern', ridge: 3, at: 0.34, size: 0.9, hovers: 90 },
      { who: 'lantern', ridge: 3, at: 0.42, size: 0.55, hovers: 150 },
      { who: 'lantern', ridge: 4, at: 0.7, size: 1.2, hovers: 120 },
    ],
  },
  bare: {
    air: '#7c5a50',
    share: 0.5,
    roles: [
      { who: 'parasol', ridge: 1, at: 0.28, size: 0.62, range: 190 },
      { who: 'parasol', ridge: 1, at: 0.72, size: 0.5, range: 220 },
    ],
  },
  lava: {
    air: '#a8482a',
    share: 0.44,
    roles: [
      { who: 'worm', ridge: 2, at: 0.18, size: 0.8, habit: 'dives' },
      { who: 'worm', ridge: 1, at: 0.5, size: 0.9, habit: 'dives' },
      { who: 'worm', ridge: 2, at: 0.74, size: 0.9, habit: 'dives' },
    ],
  },
  floes: { air: '#c9b4bc', share: 0.5, roles: [{ who: 'ray', ridge: 0, at: 0, size: 0.4, flies: 210 }] },
  ash: {
    air: '#8a7480',
    share: 0.5,
    roles: [
      { who: 'ram', ridge: 2, at: 0.22, size: 0.68, range: 70, tempo: 0.5 },
      { who: 'ram', ridge: 2, at: 0.28, size: 0.34, range: 70, tempo: 0.8 },
      { who: 'ram', ridge: 2, at: 0.6, size: 0.62, range: 80, tempo: 0.5 },
      { who: 'ram', ridge: 2, at: 0.9, size: 0.7, range: 70, tempo: 0.5 },
    ],
  },
  blue: { air: '#5a94dc', share: 0.5, roles: [{ who: 'eel', ridge: 0, at: 0, size: 0.46, flies: 130 }] },
};

/** Whoever flies across the sky needs this long, and then it stays away for a while. In seconds. */
const CROSSING = { seconds: 46, away: 18 };
/** They notice a pulse a moment later, because they are so far away. */
const HEARS_AFTER = 0.55;

/** They look for the highest place that is not farther away than this part of the whole row. */
const HILLTOP = 0.045;

/** Up there, everybody can see them against the sky. */
function hilltop(groundY: (x: number) => number, around: number, reach: number): number {
  let best = around;
  for (let x = around - reach; x <= around + reach; x += 6) if (groundY(x) < groundY(best)) best = x;
  return best;
}

export class FarLife implements Living {
  private readonly giants: { actor: Actor; role: FarRole; closeness: number; width: number }[] = [];
  private untilHeard = Infinity;
  private presence = 1;

  constructor(private readonly kit: ArtKit) {
    const { planet, scene, pictures, stage, isStill } = kit;
    const { air, share, roles } = HORIZONS[planet.terrain];
    const ridges = ridgesOf(kit);
    for (const role of roles) {
      const ridge = ridges[role.ridge];
      if (!ridge) continue;
      const { width, scroll, depth } = ridge;
      // A little below the edge, so that the hill hides the feet.
      const groundY = (at: number): number => ridge.groundY(at) + 7;
      const x = role.flies === undefined ? hilltop(groundY, role.at * width, width * HILLTOP) : 0;
      const above = role.flies ?? role.hovers;
      const actor = new Actor(
        scene,
        pictures,
        groundY,
        isStill,
        {
          who: role.who,
          x,
          y: groundY(x) - (above ?? 0),
          size: role.size,
          depth: depth - 0.5,
          scroll,
          haze: { color: rgb(air), share },
          facing: 1,
          ...(role.habit && { habit: role.habit }),
          ...(role.tempo !== undefined && { tempo: role.tempo }),
          range: role.habit === 'rolls' ? width / 2 / role.size + 200 : (role.range ?? 0),
        },
        stage,
      );
      this.giants.push({ actor, role, closeness: scroll.x, width });
    }
  }

  update(moment: Moment): void {
    const { seconds, time, fright, isTense = false } = moment;
    this.presence += ((isTense ? 0 : 1) - this.presence) * (1 - Math.exp(-1.6 * seconds));
    if (fright) this.untilHeard = HEARS_AFTER;
    this.untilHeard -= seconds;
    const isHeard = this.untilHeard <= 0;
    if (isHeard) this.untilHeard = Infinity;
    for (const { actor, role, closeness, width } of this.giants) {
      // Their world moves more slowly than ours.
      const scrollX = moment.scrollX * closeness;
      if (isHeard) actor.startle();
      actor.presence = this.presence;
      if (role.flies !== undefined) this.cross(actor, time, width);
      actor.update({ ...moment, scrollX: scrollX - VIEW.width, back: 3, explorer: { x: -9999, y: 0, stepped: false } });
    }
  }

  /** Once across the whole sky, up and down on slow waves. */
  private cross(actor: Actor, time: number, width: number): void {
    const round = CROSSING.seconds + CROSSING.away;
    const t = this.kit.isStill() ? 0.5 : ((time + round * 0.72) % round) / CROSSING.seconds;
    actor.offset.x = -260 + (width + 520) * t;
    actor.offset.y = Math.sin(time * 0.3) * 24;
  }
}
