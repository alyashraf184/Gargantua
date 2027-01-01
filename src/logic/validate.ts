import type { Layout, Planet, ScanTarget, Source, StarSystem, Tag } from '../data/types';
import { isOverLedge, ledgeY, Terrain } from './terrain';

/**
 * Looks for mistakes in the planet data that TypeScript cannot see, such as two
 * targets with the same id or a hill that is too steep to walk on. The tests
 * run this, so a mistake in a new planet is caught before anyone plays it.
 */

export interface GameData {
  planets: readonly Planet[];
  systems: readonly StarSystem[];
  sources: Readonly<Record<string, Source>>;
}

const TAGS: readonly Tag[] = ['measured', 'theory', 'imagined'];
const TARGETS_PER_PLANET = 5;
const EASY_TARGETS = 3;
/** 1 means 45 degrees. */
const STEEPEST_SLOPE = 1;
/** The ship needs this much flat ground on each side. */
const SHIP_ROOM = 100;

/** Returns one plain sentence per problem. An empty list means all is well. */
export function findProblems(data: GameData): string[] {
  const problems: string[] = [];
  const systemIds = new Set(data.systems.map((system) => system.id));

  for (const repeated of findRepeats(data.planets.map((planet) => planet.id))) {
    problems.push(`Two planets share the id "${repeated}".`);
  }
  const targetIds = data.planets.flatMap((planet) => planet.targets.map((target) => target.id));
  for (const repeated of findRepeats(targetIds)) {
    problems.push(`Two scan targets share the id "${repeated}".`);
  }

  for (const [key, source] of Object.entries(data.sources)) {
    if (!source.name || !source.url.startsWith('https://')) {
      problems.push(`Source "${key}" needs a name and a link that starts with https://.`);
    }
  }

  for (const system of data.systems) {
    const { starTemperatureK, starRadiusSuns, distanceLightYears, planetsSource } = system;
    const used = [starTemperatureK, starRadiusSuns, distanceLightYears].map((fact) => fact.source);
    for (const key of [...used, planetsSource]) {
      if (!(key in data.sources)) problems.push(`${system.name}: unknown source ("${key}").`);
    }
  }

  for (const planet of data.planets) {
    const say = (problem: string): void => void problems.push(`${planet.name}: ${problem}`);
    if (!systemIds.has(planet.system)) say(`its star system "${planet.system}" does not exist.`);
    checkNumbers(planet, data.sources, say);
    checkTargets(planet, data.sources, say);
    checkLightPaths(planet, data.sources, say);
    checkLayout(planet.layout, planet.targets, say);
  }
  return problems;
}

function findRepeats(values: readonly string[]): string[] {
  return [...new Set(values.filter((value, index) => values.indexOf(value) !== index))];
}

function checkNumbers(
  planet: Planet,
  sources: GameData['sources'],
  say: (problem: string) => void,
): void {
  const { massEarths, radiusEarths, yearDays, orbitAu, temperature } = planet;
  const numbers = { massEarths, radiusEarths, yearDays, orbitAu, temperature };
  for (const [name, number] of Object.entries(numbers)) {
    if (!(number.value > 0)) say(`${name} must be a number above zero.`);
    if (!(number.source in sources)) say(`${name} has no known source ("${number.source}").`);
  }
  for (const key of planet.noteSources) {
    if (!(key in sources)) say(`the notes use an unknown source ("${key}").`);
  }
}

/** Golden paths say that they were measured. So every one of them has to say by whom. */
function checkLightPaths({ layout }: Planet, sources: GameData['sources'], say: (problem: string) => void): void {
  for (const { shape, name, sources: keys, x, width } of layout.lightPaths ?? []) {
    if (keys.length === 0) say(`the golden path "${name}" needs a source.`);
    for (const key of keys) if (!(key in sources)) say(`the golden path "${name}" uses an unknown source ("${key}").`);
    const [from, to] = shape === 'orbit' ? [x - width / 2, x + width / 2] : [x, x + width];
    if (from < 0 || to > layout.width) say(`the golden path "${name}" leaves the world.`);
  }
}

function checkTargets(
  planet: Planet,
  sources: GameData['sources'],
  say: (problem: string) => void,
): void {
  const { targets } = planet;
  if (targets.length !== TARGETS_PER_PLANET) {
    say(`has ${targets.length} scan targets, but needs ${TARGETS_PER_PLANET}.`);
  }
  const easy = targets.filter((target) => target.find === 'easy').length;
  if (easy !== EASY_TARGETS) say(`has ${easy} easy targets, but needs ${EASY_TARGETS}.`);

  for (const target of targets) {
    if (!TAGS.includes(target.tag)) say(`"${target.title}" has no valid tag.`);
    const sentences = countSentences(target.story);
    if (sentences < 2 || sentences > 3) {
      say(`"${target.title}" has ${sentences} sentences, but needs 2 or 3.`);
    }
    if (!target.compare || !target.clue) say(`"${target.title}" needs a comparison and a clue.`);
    if (target.tag !== 'imagined' && target.sources.length === 0) {
      say(`"${target.title}" is tagged ${target.tag}, so it needs a source.`);
    }
    for (const key of target.sources) {
      if (!(key in sources)) say(`"${target.title}" uses an unknown source ("${key}").`);
    }
  }
}

/** Counts dots, question marks and exclamation marks at the end of a word. */
function countSentences(story: readonly string[]): number {
  return story.join(' ').match(/[.!?](?=\s|$)/g)?.length ?? 0;
}

function checkLayout(
  layout: Layout,
  targets: readonly ScanTarget[],
  say: (problem: string) => void,
): void {
  const { corners, width, shipX } = layout;
  if (corners[0]?.[0] !== 0 || corners.at(-1)?.[0] !== width) {
    say(`the ground must start at x = 0 and end at x = ${width}.`);
    return;
  }

  // The rolling curve is 1.5 times steeper in the middle than a straight line.
  const curve = layout.ground === 'rolling' ? 1.5 : 1;
  for (let i = 1; i < corners.length; i++) {
    const [x0, y0] = corners[i - 1];
    const [x1, y1] = corners[i];
    if (x1 < x0) say(`the ground goes backward at x = ${x0}.`);
    if (x1 > x0 && (Math.abs(y1 - y0) / (x1 - x0)) * curve > STEEPEST_SLOPE) {
      say(`the ground is too steep to walk on at x = ${x0}.`);
    }
  }

  const terrain = new Terrain(layout);
  const shipY = terrain.groundY(shipX);
  if ([-SHIP_ROOM, SHIP_ROOM].some((dx) => Math.abs(terrain.groundY(shipX + dx) - shipY) > 2)) {
    say('the ship needs flat ground on both sides.');
  }

  for (const { x, width: wide } of layout.stones) {
    if (x - wide / 2 <= 0 || x + wide / 2 >= width) say(`the stone at x = ${x} is outside the world.`);
    if (Math.abs(x - shipX) < SHIP_ROOM + wide / 2) say(`the stone at x = ${x} is in the way of the ship.`);
  }

  checkSea(layout, terrain, say);
  checkSky(layout, terrain, say);
  for (const target of targets) {
    if (target.x <= 0 || target.x >= width) {
      say(`"${target.title}" is outside the world.`);
    } else if (target.y !== undefined && !isOnSomething(terrain, target.x, target.y)) {
      say(`"${target.title}" floats in the air at y = ${target.y}.`);
    }
  }
}

function checkSea({ sea, blocks = [], shipX, width }: Layout, terrain: Terrain, say: (problem: string) => void): void {
  for (const block of blocks) {
    if (block.x < 0 || block.x + block.width > width) say(`the block at x = ${block.x} is outside the world.`);
  }
  if (!sea) return;
  if (terrain.groundY(shipX) > sea.y) say('the ship stands under water.');
  for (const { x, top } of sea.bubbles) {
    const isBlocked = blocks.some((it) => x > it.x && x < it.x + it.width && it.y + it.height > top);
    if (top < sea.y || top > terrain.groundY(x) - 100 || isBlocked) {
      say(`the bubbles at x = ${x} do not rise through open water.`);
    }
  }
}

/** The feet of somebody in the sky, and everything that they stand on, need room above and below. */
function checkSky({ sky, blocks = [], stones, shipX }: Layout, terrain: Terrain, say: (problem: string) => void): void {
  if (!sky) return;
  if (!(sky.top < sky.hot && sky.hot < sky.bottom && sky.bottom < terrain.height)) say('the sky is upside down.');
  if (terrain.groundY(shipX) > sky.hot) say('the ship stands where it is too hot.');
  for (const { x } of stones) {
    if (terrain.groundY(x) > sky.bottom) say(`the stone at x = ${x} has nothing to stand on.`);
  }
  for (const { x, y, isDeck } of blocks) {
    if (isDeck && y < sky.top) say(`nobody can stand on the deck at x = ${x}.`);
  }
}

function isOnSomething(terrain: Terrain, x: number, y: number): boolean {
  const tops = terrain.ledges
    .filter((ledge) => isOverLedge(ledge, x))
    .map((ledge) => ledgeY(ledge, x));
  return [terrain.groundY(x), ...tops].some((top) => Math.abs(top - y) <= 2);
}
