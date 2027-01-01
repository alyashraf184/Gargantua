import { BODY, GLASS, LANTERN } from '../../config/adventureTuning';
import { COMFORT } from '../../config/tuning';
import type {
  Adventure, CreaturePlace, FloePlan, GuardianPlan, ItemWay, Mission, MissionStep, ShardSpot, Spot, Updraft,
} from '../../data/adventure';
import type { Layout, Planet, Source, Stretch } from '../../data/types';
import { jumpHeight, relativeGravity } from '../gravity';
import { isOverLedge, ledgeY, type Terrain } from '../terrain';
import { buildTerrain } from './adventureRun';
import { Cover } from './cover';

/**
 * Looks for mistakes in the data of an adventure, like validate.ts does for the
 * planets. It returns one plain sentence per problem.
 */
export function findAdventureProblems(
  planet: Planet,
  adventure: Adventure,
  sources: Readonly<Record<string, Source>>,
): string[] {
  const problems: string[] = [];
  const { layout } = planet;
  const place: Place = {
    layout,
    terrain: buildTerrain(layout, adventure),
    say: (problem) => void problems.push(`${planet.name}: ${problem}`),
  };
  const { mission, shards, creatures, roofs, winds, dangers, geysers = [], updrafts = [], guardian } = adventure;

  shards.forEach((spot, i) => checkShard(place, `shard ${i + 1}`, spot));
  updrafts.forEach((updraft) => checkUpdraft(place, updraft));
  geysers.forEach(({ x }) => checkSpot(place, 'a geyser', { x }));
  roofs.forEach((roof) => checkStretch(place, 'a roof', roof));
  winds.forEach((wind) => checkStretch(place, 'a wind', wind));
  creatures.forEach((creature) => checkCreature(place, creature));
  checkSleepers(place, adventure, planet.targets);
  checkFloes(place, adventure.floes ?? []);
  if (guardian) checkGuardian(place, guardian);
  checkMission(place, mission, guardian !== undefined);
  const jump = jumpHeight(relativeGravity(planet.massEarths.value, planet.radiusEarths.value));
  mission.steps.forEach((step) => void (step.do === 'collect' && checkItems(place, step.spots, step.way, jump)));
  checkStorm(place, adventure);
  checkLight(place, adventure);
  checkVolcano(place, adventure);
  checkGlass(place, adventure);
  for (const { name, tag, sources: keys } of dangers) {
    if (tag !== 'imagined' && keys.length === 0) place.say(`"${name}" is tagged ${tag}, so it needs a source.`);
    for (const key of keys) if (!(key in sources)) place.say(`"${name}" uses an unknown source ("${key}").`);
  }
  return problems;
}

/** The top of a floe is at most this high above the water, and there is this much water around it. */
const FLOE_ABOVE = 34;
const FLOE_ROOM = 24;

interface Place {
  layout: Layout;
  terrain: Terrain;
  say: (problem: string) => void;
}

/** Every place that matters for a step. */
export function spotsOf(step: MissionStep): readonly Spot[] {
  switch (step.do) {
    case 'use':
      return [step.at];
    case 'collect':
      return step.spots;
    case 'reach':
      return [{ x: step.x, y: step.y }];
    case 'calm':
      return [];
  }
}

function checkSpot({ layout, terrain, say }: Place, name: string, spot: Spot): void {
  if (spot.x <= 0 || spot.x >= layout.width) say(`${name} is outside the world.`);
  else if (!isOnSomething(terrain, spot)) say(`${name} floats in the air.`);
}

function checkShard(place: Place, name: string, spot: ShardSpot): void {
  if (!spot.isFlying) return checkSpot(place, name, spot);
  if (spot.y === undefined || spot.y > place.terrain.groundY(spot.x) - 80) place.say(`${name} should fly higher.`);
}

function checkUpdraft({ layout, terrain, say }: Place, { x, width, top }: Updraft): void {
  if (x - width / 2 <= 0 || x + width / 2 >= layout.width) say(`the rising air at x = ${x} is outside the world.`);
  else if (terrain.groundY(x) - top < 200) say(`the rising air at x = ${x} ends too close to the ground.`);
}

/** Nobody should wake somebody up only because they read a sign or repair a machine. In pixels. */
const SLEEPS_AWAY_FROM = { machine: 100, target: 60 };

function checkSleepers({ say }: Place, { creatures, mission }: Adventure, targets: Planet['targets']): void {
  const machines = mission.steps.flatMap((step) => (step.do === 'use' ? [step.at.x] : []));
  for (const creature of creatures) {
    if (creature.kind !== 'wishling') continue;
    const at = creature.sleeps ?? (creature.roams.from + creature.roams.to) / 2;
    if (at < creature.roams.from || at > creature.roams.to) say(`the wishling at x = ${at} sleeps outside of its own place.`);
    const isInTheWay = (spots: readonly number[], room: number): boolean => spots.some((x) => Math.abs(x - at) < room);
    if (isInTheWay(machines, SLEEPS_AWAY_FROM.machine)) say(`the wishling at x = ${at} sleeps in front of a machine.`);
    if (isInTheWay(targets.map(({ x }) => x), SLEEPS_AWAY_FROM.target)) say(`the wishling at x = ${at} sleeps in front of a discovery.`);
  }
}

function checkStorm({ say }: Place, { storm, creatures, mission }: Adventure): void {
  if (storm && storm.push <= 0) say('a storm has to blow to the right.');
  if (!storm && creatures.some(({ kind }) => kind === 'tumbler')) say('a tumbler needs a storm.');
  mission.steps.forEach((step, i) => {
    if (step.do !== 'reach' || step.gale === undefined) return;
    const before = mission.steps[i - 1];
    const isAhead = before?.do === 'use' && step.x > before.at.x;
    if (step.gale <= 0 || !isAhead) say(`the storm in step ${i + 1} blows against you.`);
  });
}

/** The star and its light: flares, sails that keep them away, and small stones that fall from the sky. */
function checkLight(place: Place, { flares, drizzle = [], heat = 1, mission }: Adventure): void {
  const { layout, say } = place;
  if (heat < 1) say('the heat has to make the suit warm up faster, not slower.');
  for (const stretch of drizzle) {
    checkStretch(place, 'a rain of stones', stretch);
    const { from, to } = stretch;
    const isOverShip = to > layout.shipX - COMFORT.shipSafeRadius && from < layout.shipX + COMFORT.shipSafeRadius;
    if (isOverShip) say('it rains stones on the ship.');
  }
  mission.steps.forEach((step, i) => {
    if (step.do !== 'reach' || !step.sail) return;
    const before = mission.steps[i - 1];
    const isAhead = before?.do === 'use' && step.x > before.at.x;
    if (!flares) say(`the sail in step ${i + 1} has no flare to keep away.`);
    if (step.sail.speed <= 0 || !isAhead) say(`the sail in step ${i + 1} flies the wrong way.`);
  });
}

/** From anywhere in the sky, the next cover is at most this far away. */
const GLASS_COVER_WITHIN = 850;

/** From anywhere in the open, the next cover is at most this far away. That is a run of less than four seconds. */
const COVER_WITHIN = 700;

/** Nobody should be surprised by an eruption in the middle of nowhere. */
function checkVolcano({ layout, terrain, say }: Place, { volcano, updrafts = [], roofs }: Adventure): void {
  if (!volcano) {
    if (updrafts.some((it) => it.isHot)) say('a chimney has no volcano that makes it blow.');
    return;
  }
  const cover = new Cover(terrain, layout, [...layout.shelters, ...roofs], updrafts);
  for (const { from, to } of cover.openSky) {
    for (let x = from; x <= to; x += 50) {
      if (Math.abs(cover.wayFrom(x, true)) <= COVER_WITHIN) continue;
      say(`nobody at x = ${Math.round(x)} can reach a roof in time.`);
      return;
    }
  }
}

/** In a storm of glass there has to be something big to hide behind, and it has to be close. */
function checkGlass({ layout, terrain, say }: Place, { glass, guardian }: Adventure): void {
  if (!glass) return;
  const { sky, blocks } = terrain;
  if (!sky) return say('a storm of glass needs a sky without ground.');
  if (glass.push <= 0) say('a storm of glass has to blow to the right.');
  const roomy = blocks.filter(({ height }) => height > BODY.height + GLASS.thickness * 2);
  for (let x = 50; x < layout.width; x += 50) {
    // While the guardian is awake, no storm comes.
    if (guardian && x > guardian.arena.from && x < guardian.arena.to) continue;
    const isClose = roomy.some((it) => Math.abs(it.x + it.width + GLASS.lee / 2 - x) < GLASS_COVER_WITHIN);
    if (isClose) continue;
    return say(`nobody at x = ${x} can hide from the glass in time.`);
  }
}

function isOnSomething(terrain: Terrain, { x, y }: Spot): boolean {
  if (y === undefined) return true;
  const tops = terrain.ledges.filter((it) => isOverLedge(it, x)).map((it) => ledgeY(it, x));
  return [terrain.groundY(x), ...tops].some((top) => Math.abs(top - y) <= 2);
}

function checkStretch({ layout, say }: Place, name: string, { from, to }: Stretch): void {
  if (from >= to || from < 0 || to > layout.width) say(`${name} has no proper start and end.`);
}

function checkCreature(place: Place, creature: CreaturePlace): void {
  const { layout, terrain, say } = place;
  if (creature.kind === 'lantern' || creature.kind === 'eel') {
    const { kind, x, y } = creature;
    const range = creature.kind === 'lantern' ? creature.range + LANTERN.size : 0;
    if (!isOpen(terrain, x, y - range, y + range)) say(`the ${kind} at x = ${x} needs more room around it.`);
    return;
  }
  if (creature.kind === 'moth') {
    if (creature.y > terrain.groundY(creature.x) - 60) say(`the moth at x = ${creature.x} is too low.`);
    return;
  }
  if (creature.kind === 'leaper') {
    if ('x' in creature) {
      const { sea = Infinity } = terrain;
      if (terrain.groundY(creature.x) < sea + 40) say(`the leaper at x = ${creature.x} needs deeper water.`);
    } else if (!layout.pools[creature.pool]) {
      say(`a leaper lives in pool ${creature.pool}, which does not exist.`);
    }
    return;
  }
  const { kind, roams } = creature;
  checkStretch(place, `a ${kind}`, roams);
  checkHome(place, `the ${kind} at x = ${roams.from}`, roams);
}

/** Is there nothing but water or sky between these two heights? The holes of eels are right at the edge of it. */
function isOpen(terrain: Terrain, x: number, top: number, bottom: number): boolean {
  const { sea, sky, blocks } = terrain;
  const isFree = blocks.every((it) => x <= it.x || x >= it.x + it.width || bottom <= it.y || top >= it.y + it.height);
  if (sky) return top > sky.top && bottom < sky.bottom && isFree;
  const ground = Math.max(terrain.groundY(x - 1), terrain.groundY(x + 1));
  return sea !== undefined && top > sea && isFree && bottom < ground;
}

/** Floes swim on open water, and they never push each other or the land. */
function checkFloes({ layout, terrain, say }: Place, floes: readonly FloePlan[]): void {
  const { sea = -Infinity } = terrain;
  floes.forEach(({ y, width, stops }, i) => {
    const name = `floe ${i + 1}`;
    if (y >= sea || y < sea - FLOE_ABOVE) say(`${name} does not lie on the water.`);
    const [from, to] = [Math.min(...stops) - FLOE_ROOM, Math.max(...stops) + width + FLOE_ROOM];
    for (let x = from; x <= to; x += 10) {
      if (terrain.groundY(x) > y) continue;
      say(`${name} runs aground at x = ${x}.`);
      break;
    }
    const others = [
      ...floes.slice(i + 1).map((it) => ({ stops: it.stops, width: it.width })),
      ...layout.ledges.filter((it) => it.floe === 'steady').map((it) => ({ stops: [it.x, it.x], width: it.width })),
    ];
    for (const other of others) {
      const gaps = stops.map((x, tide) => gapBetween({ x, width }, { x: other.stops[tide], width: other.width }));
      if (Math.min(...gaps) < FLOE_ROOM) say(`${name} bumps into the ice next to it.`);
    }
  });
}

/** How much water is between two pieces of ice. Below zero, they overlap. */
function gapBetween(a: { x: number; width: number }, b: { x: number; width: number }): number {
  return Math.max(b.x - a.x - a.width, a.x - b.x - b.width);
}

/** Whoever lives on this stretch needs ground without cliffs, and has to leave others in peace. */
function checkHome({ layout, terrain, say }: Place, name: string, { from, to }: Stretch): void {
  const isTorn = terrain.cliffs.some(({ x, top, bottom }) => x > from && x < to && bottom - top > 10);
  if (isTorn) say(`${name} would have to go through a cliff.`);
  const { shipX, stones } = layout;
  if (to > shipX - COMFORT.shipSafeRadius && from < shipX + COMFORT.shipSafeRadius) {
    say(`${name} comes too close to the ship.`);
  }
  // Whoever wakes up at a stone needs a moment of peace.
  for (const { x, width } of stones) {
    if (x + width / 2 > from && x - width / 2 < to) say(`${name} comes too close to the stone at x = ${x}.`);
  }
}

function checkGuardian(place: Place, { arena, home, rounds, floats }: GuardianPlan): void {
  const { terrain, say } = place;
  const { sky, blocks } = terrain;
  if ((sky !== undefined) !== (floats !== undefined)) say('a guardian floats exactly where there is no ground.');
  if (sky && blocks.some(({ x, width }) => x < arena.to && x + width > arena.from)) say('something is in the way of the guardian.');
  checkStretch(place, 'the place of the guardian', arena);
  checkHome(place, 'the guardian', arena);
  if (home <= arena.from || home >= arena.to) say('the guardian sleeps outside its place.');
  if (arena.to - arena.from < 600) say('the guardian needs more room.');
  if (rounds.length === 0 || rounds.some((moves) => moves.length === 0)) say('the guardian has a round without moves.');
  const heights = Array.from({ length: 41 }, (_, i) => terrain.groundY(arena.from + ((arena.to - arena.from) * i) / 40));
  if (Math.max(...heights) - Math.min(...heights) > 8) say('the place of the guardian is not flat.');
}

/** Whoever jumps against something that hangs should not need a perfect jump. */
const EASY_JUMP = 0.7;

/** Every errand has its own way to find things, and each of them can go wrong in its own way. */
function checkItems(place: Place, spots: readonly Spot[], way: ItemWay | undefined, jump: number): void {
  const { say, terrain } = place;
  if (way?.is === 'blown') {
    if (way.to.length !== spots.length) say('the wind has to know where to blow each of the things.');
    way.to.forEach((spot) => checkSpot(place, 'a place where the wind blows something', spot));
  }
  if (way?.is === 'hanging' && way.height > jump * EASY_JUMP) say('something hangs too high to jump against it.');
  if (way?.is === 'hidden' && way.seenFrom >= way.heardFrom) say('something can be seen before it can be heard.');
  if (way?.is !== 'circling') return;
  for (const { x, y = 0 } of spots) {
    const isFree = [-1, -0.5, 0, 0.5, 1].every((side) =>
      isOpen(terrain, x + side * way.width, y - way.height - BODY.height, y + way.height),
    );
    if (!isFree) say(`what flies in circles at x = ${x} bumps into something.`);
  }
}

function checkMission(place: Place, { steps }: Mission, hasGuardian: boolean): void {
  const { say, terrain } = place;
  if (steps.length === 0) say('the mission has no steps.');
  if (steps.some((step) => step.do === 'calm') !== hasGuardian) say('a guardian and a step to calm it belong together.');
  steps.forEach((step, i) => {
    const name = `step ${i + 1} of the mission`;
    // Things that fly in circles never touch the ground. checkItems() looks after them.
    const isFlying = step.do === 'collect' && step.way?.is === 'circling';
    if (!isFlying) for (const spot of spotsOf(step)) checkSpot(place, name, spot);
    if (step.do !== 'reach') return;
    // Whoever is too late starts the escape again at this machine.
    const before = steps[i - 1];
    if (before?.do !== 'use') say(`the escape in step ${i + 1} does not begin at a machine.`);
    else if (Math.abs(before.at.x - step.x) < 400 && step.y === undefined) say(`the escape in step ${i + 1} is much too short.`);
    if (step.chase && before?.do === 'use' && step.x < before.at.x) say(`what chases you in step ${i + 1} comes from the wrong side.`);
    const { flood } = step;
    if (!flood) return;
    const goal = step.y ?? terrain.groundY(step.x);
    if (flood.to >= flood.from) say(`the flood in step ${i + 1} does not rise.`);
    if (goal > flood.to - 20) say(`the flood in step ${i + 1} would cover the goal.`);
  });
}
