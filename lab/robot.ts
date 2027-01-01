import { writeFileSync } from 'node:fs';
import { LEVEL } from './level';
import { FlipRun, NO_KEYS } from './run';
import type { Finger } from './show';
import { TICK } from './tuning';

/**
 * How fair is the level? Below is the way that it was made for, written down like people remember a
 * level: "before the wall, J". This measures how much time there is for every single key, and how
 * often somebody makes it whose fingers are a bit too early or too late. In the end, it plays the
 * whole level in one go and writes that down, so the browser can show it. From the main folder:
 *   npx rolldown lab/robot.ts --file playtest-output/flip-robot.mjs --platform node --format esm
 *   node playtest-output/flip-robot.mjs
 */
interface Move {
  key: 'jump' | 'flip' | 'dash';
  /** Press it here, counted from the beginning of the part. This is only a first guess: people find the best place by trying, and so does this. */
  at: number;
  /** Only for the orbit: counts the height on its right side, and not the way to the right. */
  isHeight?: true;
}

const jump = (at: number): Move => ({ key: 'jump', at });
const flip = (at: number): Move => ({ key: 'flip', at });
const dash = (at: number): Move => ({ key: 'dash', at });

const WAYS: readonly (readonly Move[])[] = [
  [jump(870), jump(1410), jump(1930), jump(2220), jump(2490), jump(2770)],
  [flip(300), flip(580), flip(900), flip(1130), flip(1370), flip(1590)],
  [flip(120)],
  [jump(280), dash(450)],
  [flip(140), jump(280), jump(560), flip(680), jump(1240), flip(1440), jump(1830)],
  [jump(300), flip(630), flip(800), flip(1050), flip(1220)],
  [jump(320), jump(650), jump(960), flip(1040), jump(1270), flip(1600), jump(1610), jump(1960)],
  [flip(280), { key: 'flip', at: 480, isHeight: true }],
  // Nobody has to jump in the finale: before the light, and after the light.
  [flip(250), flip(950), flip(1190), flip(1540), flip(1830), flip(2170), flip(2410)],
];

const PEOPLE = { expert: 0.02, normal: 0.045, newcomer: 0.08 };
const level = { ...LEVEL, stars: [] };

/** Right behind the flag, at rest: like after a fall. */
function atFlag(stretch: number): FlipRun {
  const run = new FlipRun(level);
  return Object.assign(run, level.checkpoints[stretch], { checkpoint: stretch });
}

/**
 * @param errors how many seconds every key is off
 * @param write gets every finger movement, to play it again later
 * @returns 1 if it works, or else how far it got
 */
function play(run: FlipRun, stretch: number, moves: readonly Move[], errors: readonly number[], write?: (finger: Finger['key']) => void): number {
  const begin = level.starts[stretch];
  const end = level.starts[stretch + 1] ?? level.goal.x;
  let next = 0;
  let holdFor = 0;
  for (let tick = 0; tick < 14 / TICK; tick++) {
    const move = moves[next];
    const speed = move?.isHeight ? run.vy : run.vx;
    const isNow =
      move !== undefined &&
      (move.isHeight
        ? run.vy < 0 && run.ride !== undefined && run.x > run.ride.rail.orbit!.star.x && run.y <= move.at + speed * errors[next]
        : run.x >= begin + move.at + speed * errors[next]);
    if (isNow) {
      next++;
      if (move.key === 'jump') holdFor = 0.45;
      write?.(move.key);
    }
    write?.('wait');
    run.tick({
      ...NO_KEYS,
      right: true,
      jump: holdFor > 0,
      jumps: isNow && move.key === 'jump',
      flips: isNow && move.key === 'flip',
      dashes: isNow && move.key === 'dash',
    });
    holdFor -= TICK;
    if (run.isDone || run.checkpoint > stretch) return 1;
    if (run.falls > 0) break;
  }
  return Math.min(0.9, (run.x - begin) / (end - begin)) * 0.9;
}

const howFar = (from: FlipRun, stretch: number, moves: readonly Move[], errors: readonly number[]): number =>
  play(from.copy(), stretch, moves, errors);

let seed = 1;
const random = (): number => (seed = (seed * 48271) % 2147483647) / 2147483647;
/** Mostly small, sometimes big: like real fingers. */
const bell = (): number => (random() + random() + random() + random() - 2) / 0.577;

function chance(from: FlipRun, stretch: number, moves: readonly Move[], varies: number, tries: number): number {
  let good = 0;
  for (let i = 0; i < tries; i++) if (howFar(from, stretch, moves, moves.map(() => bell() * varies)) === 1) good++;
  return good / tries;
}

function meanWay(from: FlipRun, stretch: number, moves: readonly Move[]): number {
  let sum = 0;
  for (let i = 0; i < 90; i++) {
    const far = howFar(from, stretch, moves, moves.map(() => bell() * 0.06));
    sum += far === 1 ? 1.5 : far;
  }
  return sum / 90;
}

/** Practice: tries every key a bit earlier and a bit later, and keeps what works most often. */
function practice(from: FlipRun, stretch: number, first: readonly Move[]): Move[] {
  let moves = [...first];
  let best = meanWay(from, stretch, moves);
  for (const step of [80, 40, 80, 40, 20, 20]) {
    for (let i = 0; i < moves.length; i++) {
      for (const way of [-2, -1, 1, 2]) {
        const other = moves.map((it, k) => (k === i ? { ...it, at: it.at + way * step } : it));
        const its = meanWay(from, stretch, other);
        if (its > best) [best, moves] = [its, other];
      }
    }
  }
  return moves;
}

/** For how many seconds does this key work, if all the others are perfect? */
function windowOf(from: FlipRun, stretch: number, moves: readonly Move[], index: number): number {
  let ticks = 0;
  for (const way of [-1, 1]) {
    for (let i = way === 1 ? 0 : 1; i < 1.2 / TICK; i++) {
      if (howFar(from, stretch, moves, moves.map((_, k) => (k === index ? way * i * TICK : 0))) < 1) break;
      ticks++;
    }
  }
  return ticks * TICK;
}

// 1. Every part on its own, like after a fall.
const ways = WAYS.map((way, stretch) => {
  const from = atFlag(stretch);
  const moves = practice(from, stretch, way);
  const chances = Object.entries(PEOPLE).map(([who, varies]) => `${who} ${String(Math.round(chance(from, stretch, moves, varies, 600) * 100)).padStart(3)}%`);
  console.log(`${stretch + 1}: ${chances.join('  ')}`);
  console.log(`   ${moves.map((it, i) => `${it.key} ${Math.round(it.at)}: ${windowOf(from, stretch, moves, i).toFixed(2)} s`).join('  |  ')}`);
  return moves;
});

// 2. The whole level in one go. You arrive everywhere with more speed than after a fall.
const run = new FlipRun(level);
const fingers: Finger[] = [];
let tick = 0;
ways.forEach((way, stretch) => {
  if (run.falls > 0) return;
  const moves = practice(run, stretch, way);
  const chances = Object.entries(PEOPLE).map(([who, varies]) => `${who} ${Math.round(chance(run, stretch, moves, varies, 300) * 100)}%`);
  play(run, stretch, moves, moves.map(() => 0), (key) => (key === 'wait' ? tick++ : fingers.push({ tick, key })));
  console.log(`in one go, ${stretch + 1}: ${run.time.toFixed(1)} s   ${chances.join('  ')}${run.falls > 0 ? '   FELL' : ''}`);
});
console.log(run.isDone ? `finished in ${run.time.toFixed(1)} s, ${run.flips} flips, ${run.closeCalls} in the last moment` : 'NOT FINISHED');
writeFileSync('playtest-output/flip-show.json', JSON.stringify(fingers));
process.exitCode = run.isDone ? 0 : 1;
