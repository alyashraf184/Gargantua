import { curve, moved, orbit, type Point, type Rail } from './rails';
import type { World } from './run';

/**
 * Three kinds of ground, and they are the three words of the whole game:
 *   measured: always holds you
 *   theory:   holds you for a moment, because nobody is sure
 *   imagined: is only there in the dream
 */
export interface Block {
  kind: 'measured' | 'theory' | 'imagined';
  x: number;
  y: number;
  width: number;
  height: number;
  /** You can jump through it from below. */
  isThin?: true;
}

/** Light that burns. It is real, so it only hurts in the truth. */
export interface Beam {
  x: number;
  width: number;
  top: number;
  bottom: number;
}

export interface Checkpoint extends Point {
  world: World;
}

/** The only words in this level: which key helps here. */
export interface Sign extends Point {
  keys: readonly string[];
}

interface Things {
  blocks: readonly Block[];
  rails: readonly Rail[];
  jellies: readonly Point[];
  moths: readonly Point[];
  beams: readonly Beam[];
  stars: readonly Point[];
  signs: readonly Sign[];
}

export interface Level extends Things {
  checkpoints: readonly Checkpoint[];
  /** Where every part begins. */
  starts: readonly number[];
  goal: Point;
}

/** A piece of the level. Its numbers count from its own beginning, so it can grow without moving the others by hand. */
interface Part extends Partial<Things> {
  length: number;
  checkpoint: Checkpoint;
}

const ground = (from: number, to: number, y: number): Block => ({ kind: 'measured', x: from, y, width: to - from, height: 1200 });
const thin = (kind: Block['kind'], from: number, to: number, y: number): Block => ({ kind, x: from, y, width: to - from, height: 20, isThin: true });
/** A wall that is only a dream. Nobody can jump over it. */
const door = (x: number, y: number): Block => ({ kind: 'imagined', x, y: y - 620, width: 46, height: 620 });
const light = (x: number, top: number, bottom: number): Beam => ({ x, width: 48, top, bottom });
const column = (x: number, from: number, to: number): Point[] =>
  Array.from({ length: Math.round((to - from) / 66) + 1 }, (_, i) => ({ x: x + (i % 2) * 12 - 6, y: from + i * 66 }));
/** Stars in a bow, like a jump. They show the way, so nobody has to explain it. */
const bow = (x1: number, y1: number, x2: number, y2: number, height: number, count: number): Point[] =>
  Array.from({ length: count }, (_, i) => {
    const t = count === 1 ? 0.5 : i / (count - 1);
    return { x: x1 + (x2 - x1) * t, y: y1 + (y2 - y1) * t - 4 * height * t * (1 - t) };
  });
const onRail = (rail: Rail, shares: readonly number[]): Point[] =>
  shares.map((share) => {
    const { x, y } = rail.points[Math.round(share * (rail.points.length - 1))];
    return { x, y: y - 26 };
  });

/** 1. Run and jump, and a bridge that is only a dream. */
const start: Part = {
  length: 2900,
  checkpoint: { x: 120, y: 600, world: 'dream' },
  blocks: [
    ground(-700, 950, 600), ground(950, 1450, 520), ground(1610, 1950, 520),
    thin('imagined', 2075, 2245, 500), thin('imagined', 2350, 2520, 470), thin('imagined', 2625, 2795, 500),
  ],
  stars: [...bow(860, 560, 1050, 470, 90, 3), ...bow(1470, 460, 1600, 460, 80, 3), { x: 2160, y: 450 }, { x: 2435, y: 420 }, { x: 2710, y: 450 }],
  signs: [{ x: 330, y: 480, keys: ['A', 'D'] }, { x: 800, y: 470, keys: ['Space'] }],
};

/** 2. Walls and light. The first flips, with solid ground below your feet. */
const doors: Part = {
  length: 1740,
  checkpoint: { x: 30, y: 520, world: 'dream' },
  blocks: [ground(0, 1740, 520), door(360, 520), door(980, 520), door(1440, 520)],
  beams: [light(670, -180, 520), light(1210, -180, 520), light(1660, -180, 520)],
  // Each of these can only be reached in one world.
  stars: [383, 694, 1003, 1234, 1463, 1684].map((x) => ({ x, y: 480 })),
  signs: [{ x: 210, y: 390, keys: ['J'] }, { x: 540, y: 390, keys: ['J'] }],
};

/** 3. The first orbit, right behind a cliff. */
const slide = curve([[182, 530], [320, 640], [530, 740], [750, 694], [920, 584], [1060, 476]]);
const cliff: Part = {
  length: 1230,
  checkpoint: { x: 50, y: 520, world: 'dream' },
  blocks: [ground(0, 190, 520)],
  rails: [slide],
  stars: onRail(slide, [0.2, 0.36, 0.52, 0.68, 0.84]),
  signs: [{ x: 100, y: 390, keys: ['J'] }],
};

/** 4. A hole that is too wide for a jump. */
const hole: Part = {
  length: 690,
  checkpoint: { x: 40, y: 560, world: 'truth' },
  blocks: [ground(0, 310, 560)],
  stars: bow(340, 480, 660, 480, 60, 4),
  signs: [{ x: 180, y: 430, keys: ['Space', 'K'] }],
};

/** 5. Stone, orbit, stone. Now you have to flip in the air. */
const shortSlide = curve([[710, 490], [840, 590], [1010, 640], [1180, 590], [1300, 496]]);
const stones: Part = {
  length: 2000,
  checkpoint: { x: 40, y: 560, world: 'truth' },
  blocks: [ground(0, 300, 560), thin('imagined', 425, 605, 520), thin('imagined', 1630, 1870, 440)],
  rails: [shortSlide],
  stars: [{ x: 515, y: 470 }, ...onRail(shortSlide, [0.45, 0.65, 0.85]), ...bow(1390, 350, 1690, 380, 50, 3)],
  signs: [{ x: 230, y: 430, keys: ['J'] }],
};

/** 6. From jelly to jelly, and right through the moths. */
const jellies: Part = {
  length: 1560,
  checkpoint: { x: 40, y: 470, world: 'dream' },
  blocks: [ground(0, 340, 470)],
  jellies: [470, 555, 890, 975, 1310, 1395].map((x) => ({ x, y: 590 })),
  moths: [...column(715, 120, 450), ...column(1135, 120, 450)],
  stars: [...bow(550, 470, 870, 470, 190, 4), ...bow(970, 470, 1290, 470, 190, 4), ...bow(1390, 470, 1640, 330, 150, 3)],
};

/** 7. Theories. Nobody is sure about them, so do not stand still. */
const SLABS = [[540, 380], [850, 340], [1160, 300], [1505, 340], [1850, 380]] as const;
const theories: Part = {
  length: 2170,
  checkpoint: { x: 40, y: 380, world: 'dream' },
  blocks: [ground(0, 360, 380), ...SLABS.map(([x, y]) => thin('theory', x, x + 160, y))],
  moths: column(1085, -20, 376),
  beams: [light(1735, -380, 720)],
  stars: SLABS.flatMap(([x, y]) => [{ x: x + 80, y: y - 50 }, { x: x + 235, y: y - 130 }]),
};

/** 8. The orbit of a planet, with its star on the right. That is where it is fastest. */
const loop = orbit({ x: 790, y: 470 }, 330, 270, 1);
const planet: Part = {
  length: 1350,
  checkpoint: { x: 40, y: 380, world: 'dream' },
  blocks: [ground(0, 310, 380)],
  rails: [loop],
  stars: [...onRail(loop, [0.02, 0.14, 0.26, 0.38]), ...bow(1150, 380, 1400, 370, 130, 3)],
  signs: [{ x: 270, y: 250, keys: ['J'] }, { x: 1190, y: 460, keys: ['J'] }],
};

/** 9. The long way down, with three crests. Light waits behind each of them, and a net of dreams below. */
const HILL = { from: 380, y: 462, slope: 0.2, waves: 62, every: 600 };
const hillAt = (along: number): number => HILL.y + HILL.slope * along + HILL.waves * (1 - Math.cos((along / HILL.every) * Math.PI * 2));
/** After the last valley it bends upward, and then goes straight up into the sky. */
const RAMP = { from: 2100, bend: 260, length: 500, steep: 1 };
const rampAt = (along: number): number => {
  const bent = Math.min(along, RAMP.bend);
  return hillAt(RAMP.from) + HILL.slope * bent - ((HILL.slope + RAMP.steep) / (2 * RAMP.bend)) * bent ** 2 - RAMP.steep * (along - bent);
};
const hill = curve(
  Array.from({ length: (RAMP.from + RAMP.length) / 50 + 1 }, (_, i): [number, number] => {
    const along = i * 50;
    return [HILL.from + along, along <= RAMP.from ? hillAt(along) : rampAt(along - RAMP.from)];
  }),
);
const CRESTS = [600, 1200, 1800];
const finale: Part = {
  length: 4400,
  checkpoint: { x: 40, y: 450, world: 'dream' },
  blocks: [
    ground(0, 390, 450),
    ...CRESTS.map((along) => thin('imagined', HILL.from + along + 244, HILL.from + along + 454, hillAt(along + 344) + 74)),
    ground(3080, 4400, 730),
  ],
  rails: [hill],
  beams: CRESTS.map((along) => light(HILL.from + along + 74, hillAt(along) - 520, hillAt(along) + 460)),
  stars: [...onRail(hill, [0.09, 0.17, 0.33, 0.41, 0.57, 0.65, 0.8, 0.88, 0.96]), ...bow(3030, 620, 3300, 650, 50, 3)],
};

function joined(parts: readonly Part[], goal: Point): Level {
  let x = 0;
  const starts = parts.map(({ length }) => (x += length) - length);
  const all = <Key extends keyof Things>(key: Key): Things[Key][number][] =>
    parts.flatMap((part, i) => (part[key] ?? []).map((it) => ('points' in it ? moved(it, starts[i]) : { ...it, x: it.x + starts[i] }))) as Things[Key][number][];
  return {
    blocks: all('blocks') as Block[],
    rails: all('rails') as Rail[],
    jellies: all('jellies'),
    moths: all('moths'),
    beams: all('beams') as Beam[],
    stars: all('stars'),
    signs: all('signs') as Sign[],
    checkpoints: parts.map(({ checkpoint }, i) => ({ ...checkpoint, x: checkpoint.x + starts[i] })),
    starts,
    goal: { ...goal, x: goal.x + starts[starts.length - 1] },
  };
}

export const LEVEL: Level = joined([start, doors, cliff, hole, stones, jellies, theories, planet, finale], { x: 3430, y: 650 });
