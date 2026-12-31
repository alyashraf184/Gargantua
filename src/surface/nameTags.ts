import type { Moment } from '../art/kit';
import { GUARDIAN } from '../config/adventureTuning';
import { VIEW } from '../config/tuning';
import type { ChasePlan, CreatureKind } from '../data/adventure';
import type { Ledge, Planet, Tag } from '../data/types';
import type { AdventureRun } from '../logic/adventure/adventureRun';
import type { Terrain } from '../logic/terrain';
import type { WorldLabel } from '../ui/worldLabels';
import { canSee, onScreen } from '../view';

const CREATURES: Readonly<Record<CreatureKind, string>> = {
  crawler: 'Dust crawler',
  moth: 'Lamp moth',
  skater: 'Curling skater',
  leaper: 'Lava leaper',
  tumbler: 'Storm tumbler',
  lantern: 'Lantern jelly',
  eel: 'Keyhole eel',
  parasol: 'Parasol giant',
};

const THIN: Readonly<Record<Planet['terrain'], string>> = {
  twilight: 'Thin sand',
  ice: 'Thin ice',
  lava: 'Thin crust',
  storm: 'Thin frost',
  deep: 'Thin ice',
  bare: 'Thin crust',
  floes: 'Thin ice',
  ash: 'Thin crust',
  blue: 'Thin glass',
};

/** Platforms closer together than this belong together, so they share a name tag. */
interface Closeness {
  across: number;
  upAndDown: number;
}
const BRIDGE: Closeness = { across: 20, upAndDown: 1 };
const STAIRS: Closeness = { across: 80, upAndDown: 90 };

/** For things that are more than a small, imagined something. */
interface Details {
  tag?: Tag;
  /** For something so big that a part of it can be out of the picture. */
  width?: number;
  /** Tags sit on the top of things. This is how far they go on below it. */
  height?: number;
}
const USUAL_HEIGHT = 70;

const CHASERS: Readonly<Record<ChasePlan['with'], { text: string; tag: Tag }>> = {
  frost: { text: 'Quick frost', tag: 'imagined' },
  ash: { text: 'Hot ash', tag: 'theory' },
  squall: { text: 'Storm of glass', tag: 'theory' },
};

/** The name tags of everything that an adventure adds to a planet, for Reality View. */
export function nameTags(
  run: AdventureRun,
  { layout, terrain: kind, targets }: Planet,
  terrain: Terrain,
  moment: Moment,
): WorldLabel[] {
  const { scrollX, scrollY, back } = moment;
  const labels: WorldLabel[] = [];
  const add = (id: string, text: string, x: number, y: number, details: Details = {}): void => {
    const { tag = 'imagined', width = 0, height = USUAL_HEIGHT } = details;
    const spot = onScreen(moment, x, y);
    const isBelow = spot.y > VIEW.height;
    const isAbove = spot.y + height / (1 + back) < 0;
    if (canSee(moment, x, width / 2) && !isAbove && !isBelow) labels.push({ id, text, tag, ...spot });
  };
  const { adventure, creatures, guardian } = run;

  creatures.forEach((creature, i) => {
    if (creature.mood === 'hidden') return;
    add(`creature-${i}`, CREATURES[creature.kind], creature.x, creature.y - creature.size);
  });
  if (guardian?.isOut) add('guardian', guardian.plan.name, guardian.x, guardian.y - GUARDIAN.height, {
      height: GUARDIAN.height,
    });
  groupsOf(adventure.phantoms, STAIRS).forEach(({ x, y, width, count }, i) => {
    add(`phantom-${i}`, count > 1 ? 'Dream stones' : 'Dream stone', x, y, { width });
  });
  terrain.walls.forEach(({ x, width, top, bottom }, i) => {
    add(`phantom-wall-${i}`, 'Dream stone', x + width / 2, top, { width, height: bottom - top });
  });
  groupsOf(adventure.brittle ?? [], BRIDGE).forEach(({ x, y, width }, i) => add(`thin-${i}`, THIN[kind], x, y, { width }));
  adventure.geysers?.forEach(({ x }, i) => {
    // The one that can be scanned has its own name tag.
    const isTarget = targets.some((it) => it.look === 'geyser' && Math.abs(it.x - x) < 80);
    if (!isTarget) add(`geyser-${i}`, 'Geyser', x, terrain.groundY(x) - 40);
  });
  adventure.updrafts?.forEach(({ x, width }, i) => {
    add(`updraft-${i}`, 'Rising air', x, terrain.groundY(x) - 90, { width, height: 90 });
  });
  // This wall is as high as the world, so its tag stays at the same height of the picture.
  const { front } = run.chase;
  const chaser = run.mission.chase && CHASERS[run.mission.chase.with];
  if (front !== undefined && chaser) add('chase', chaser.text, front, scrollY + VIEW.height * 0.4, { tag: chaser.tag });
  // Glass flies far too fast to follow it with a tag. So the tag waits where all of it comes from.
  // The glass that a guardian throws around is only imagined, like the guardian.
  if (run.glass?.rhythm.stage === 'here' && !guardian?.isRaining) {
    add('glass', 'Flying glass', scrollX + 90, scrollY + VIEW.height * 0.45, { tag: 'theory' });
  }
  // The sail flies in front of the star. Seen from here, it is right above its shadow.
  if (run.sail.x !== undefined) add('sail', 'Sail', run.sail.x, scrollY + VIEW.height * 0.22);
  // The flood is as wide as the world, so its tag stays in the middle of the picture.
  const { level } = run.lava;
  if (level !== undefined && level < layout.height) {
    add('flood', 'Rising lava', scrollX + VIEW.width / 2, level, { height: layout.height });
  }
  return labels;
}

interface Group {
  /** The middle of it, and the height of the platform there. */
  x: number;
  y: number;
  width: number;
  count: number;
}

/** Finds platforms that make a bridge or a staircase together. */
function groupsOf(ledges: readonly Ledge[], { across, upAndDown }: Closeness): Group[] {
  const groups: Ledge[][] = [];
  for (const ledge of [...ledges].sort((a, b) => a.x - b.x)) {
    const group = groups.find((it) => {
      const { x, y, width } = it[it.length - 1];
      return ledge.x - x - width < across && Math.abs(ledge.y - y) < upAndDown;
    });
    if (group) group.push(ledge);
    else groups.push([ledge]);
  }
  return groups.map((group) => {
    const [first, last] = [group[0], group[group.length - 1]];
    const width = last.x + last.width - first.x;
    const { y } = group[Math.floor(group.length / 2)];
    return { x: first.x + width / 2, y, width, count: group.length };
  });
}
