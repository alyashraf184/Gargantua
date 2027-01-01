import { Orchestra } from '../src/audio/music/orchestra';
import { COLOR, Picture } from './draw';
import { LEVEL } from './level';
import type { Point } from './rails';
import { FlipRun, type Happening, type Keys } from './run';
import { Show, type Finger } from './show';
import { FlipSound } from './sound';
import { RAIL, TICK } from './tuning';

/** The flip test: is it fun to switch between two worlds, as often as you like? */

const HANDS: Readonly<Record<string, keyof typeof held | 'restart' | 'mute'>> = {
  KeyA: 'left', ArrowLeft: 'left',
  KeyD: 'right', ArrowRight: 'right',
  KeyS: 'down', ArrowDown: 'down',
  KeyW: 'jump', ArrowUp: 'jump', Space: 'jump', KeyC: 'jump',
  KeyJ: 'flip', KeyX: 'flip', KeyF: 'flip',
  KeyK: 'dash', KeyL: 'dash', ShiftLeft: 'dash', ShiftRight: 'dash',
  KeyR: 'restart', KeyM: 'mute',
};
const held = { left: false, right: false, up: false, down: false, jump: false, flip: false, dash: false };
/** Every press counts, even if it was shorter than one picture. */
const pressed = { jump: false, flip: false, dash: false };

const BEST_KEY = 'gargantua.lab.flip';
/** The rival remembers where you were, this many times per second. */
const RIVAL_STEPS = 30;

interface Best {
  seconds: number;
  way: [x: number, y: number][];
}

const picture = new Picture(document.querySelector<HTMLCanvasElement>('#view')!);
const orchestra = new Orchestra();
FlipSound.prepare(orchestra);
/** Browsers only allow sound after somebody has pressed a key. */
let clockOfSound: AudioContext | undefined;
let audio: FlipSound | undefined;
let isMuted = false;
let run = new FlipRun(LEVEL);
let best = readBest();
let way: Best['way'] = [];
let result: string[] | undefined;
let before: Point = { x: run.x, y: run.y };
let late = 0;
let last = performance.now();
/** Only for the robot, to show how it plays. */
let show: Show | undefined;

function readBest(): Best | undefined {
  try {
    const it = JSON.parse(localStorage.getItem(BEST_KEY) ?? '') as Best;
    return typeof it.seconds === 'number' && Array.isArray(it.way) ? it : undefined;
  } catch {
    return undefined;
  }
}

const clock = (seconds: number): string => `${Math.floor(seconds / 60)}:${(seconds % 60).toFixed(1).padStart(4, '0')}`;

function startOver(): void {
  run = new FlipRun(LEVEL);
  way = [];
  result = undefined;
  before = { x: run.x, y: run.y };
  picture.jumpTo(run);
  audio?.setWorld(run.world);
}

function unlockSound(): void {
  if (clockOfSound) return;
  clockOfSound = new AudioContext();
  audio = new FlipSound(clockOfSound, orchestra);
  audio.setVolume(isMuted ? 0 : 1);
  audio.setWorld(run.world);
  window.setInterval(() => audio?.tick(), 100);
}
document.addEventListener('visibilitychange', () => void (document.hidden ? clockOfSound?.suspend() : clockOfSound?.resume()));

/* ---------- the keys ---------- */

window.addEventListener('keydown', (event) => {
  const hand = HANDS[event.code];
  if (!hand || event.ctrlKey || event.metaKey || event.altKey) return;
  event.preventDefault();
  if (event.repeat) return;
  unlockSound();
  if (hand === 'restart') return startOver();
  if (hand === 'mute') {
    isMuted = !isMuted;
    return audio?.setVolume(isMuted ? 0 : 1);
  }
  held[hand] = true;
  if (event.code === 'KeyW' || event.code === 'ArrowUp') held.up = true;
  if (hand === 'jump' || hand === 'flip' || hand === 'dash') pressed[hand] = true;
});
window.addEventListener('keyup', ({ code }) => {
  const hand = HANDS[code];
  if (!hand || hand === 'restart' || hand === 'mute') return;
  held[hand] = false;
  if (code === 'KeyW' || code === 'ArrowUp') held.up = false;
});
window.addEventListener('pointerdown', ({ button }) => {
  unlockSound();
  pressed[button === 2 ? 'dash' : 'flip'] = true;
});
window.addEventListener('contextmenu', (event) => event.preventDefault());
window.addEventListener('blur', () => {
  for (const hand of Object.keys(held) as (keyof typeof held)[]) held[hand] = false;
});

function keysNow(): Keys {
  if (show) return show.next();
  const keys = { ...held, jumps: pressed.jump, flips: pressed.flip, dashes: pressed.dash };
  Object.assign(pressed, { jump: false, flip: false, dash: false });
  return keys;
}

/* ---------- what you see and hear ---------- */

function react(happening: Happening): void {
  const { x, y } = happening;
  switch (happening.kind) {
    case 'jump':
      audio?.play('jump');
      picture.squeeze(-0.32);
      picture.burst({ x, y }, 4, COLOR.ink, 90);
      break;
    case 'land':
      audio?.play('land', Math.min(1, happening.speed / 900));
      picture.squeeze(Math.min(0.42, happening.speed / 1900));
      if (happening.speed > 300) picture.burst({ x, y }, 6, COLOR.ink, 120);
      break;
    case 'flip': {
      const isTruth = happening.world === 'truth';
      audio?.play('gate', isTruth ? 0.95 : 0.3);
      audio?.setWorld(happening.world);
      picture.flipped({ x, y });
      break;
    }
    case 'close':
      audio?.play('near-miss');
      audio?.play('shard', 1);
      picture.ring({ x, y });
      picture.burst({ x, y: y - 20 }, 12, COLOR.measured, 330);
      break;
    case 'pull-up':
      audio?.play('land', 0.2);
      picture.squeeze(-0.2);
      break;
    case 'dash':
      audio?.play('swoosh');
      picture.burst({ x, y: y - 20 }, 9, COLOR.scarf, 160);
      break;
    case 'bounce':
      audio?.play('bounce', 0.6);
      audio?.play('lift');
      picture.squeeze(-0.45);
      picture.burst({ x, y: y - 20 }, 12, COLOR.jelly, 240);
      break;
    case 'grab':
      audio?.play('gate', 0.6);
      picture.pulled(happening.pulled);
      picture.burst({ x, y }, 8, COLOR.measured, 200);
      break;
    case 'crumble':
      audio?.play('break');
      picture.burst({ x, y }, 12, COLOR.theory, 170);
      break;
    case 'star':
      audio?.play('shard', Math.min(1, happening.streak / 7));
      picture.burst({ x, y }, 7, COLOR.ink, 170);
      break;
    case 'checkpoint':
      audio?.play('item');
      picture.burst({ x, y: y - 60 }, 14, COLOR.scarf, 220);
      break;
    case 'lost':
      audio?.play('hurt');
      picture.burst({ x, y: y - 20 }, 26, happening.by === 'light' ? COLOR.measured : COLOR.scarf, 380);
      break;
    case 'again':
      audio?.setWorld(run.world);
      before = { x, y };
      break;
    case 'goal':
      audio?.play('mission-done');
      // Here at the end, the dream and the truth sound together.
      audio?.setWorld('both');
      picture.burst({ x, y: y - 20 }, 60, COLOR.measured, 460);
      finish();
      break;
    case 'let-go':
      break;
  }
}

function finish(): void {
  const { time, flips, falls, stars, closeCalls } = run;
  const isBest = !best || time < best.seconds;
  if (isBest && !show) {
    best = { seconds: time, way };
    try {
      localStorage.setItem(BEST_KEY, JSON.stringify(best));
    } catch {
      // Then the rival is only there until the tab is closed.
    }
  }
  result = [
    clock(time),
    isBest ? 'Your best time!' : `Your best time is ${clock(best!.seconds)}`,
    `${flips} flips, ${closeCalls} of them in the last moment     ${falls} ${falls === 1 ? 'fall' : 'falls'}     ${stars.size} of ${LEVEL.stars.length} stars`,
    'R  one more try',
  ];
}

/** Your best run, at this moment of its time. */
function rivalNow(): Point | undefined {
  if (!best || !run.hasBegun || run.isDone) return undefined;
  const at = best.way[Math.floor(run.time * RIVAL_STEPS)];
  return at && { x: at[0], y: at[1] };
}

function frame(now: number): void {
  requestAnimationFrame(frame);
  const seconds = Math.min(0.05, (now - last) / 1000);
  last = now;
  late += seconds;
  while (late >= TICK) {
    late -= TICK;
    before = { x: run.x, y: run.y };
    run.tick(keysNow());
    for (const happening of run.takeHappenings()) react(happening);
    if (run.hasBegun && !run.isDone && way.length <= run.time * RIVAL_STEPS) way.push([Math.round(run.x), Math.round(run.y)]);
  }
  const share = late / TICK;
  const at = { x: before.x + (run.x - before.x) * share, y: before.y + (run.y - before.y) * share };
  audio?.setLoop('scan', run.ride ? 0.15 + 0.45 * (Math.abs(run.ride.speed) / RAIL.fastest) : 0);
  if (run.ride) picture.burst(run, 1, COLOR.measured, 110);
  audio?.setProgress(run.checkpoint / (LEVEL.checkpoints.length - 1));
  const words = {
    time: clock(run.time),
    best: best && clock(best.seconds),
    stars: `${run.stars.size} of ${LEVEL.stars.length} stars`,
    result,
    isWaiting: !run.hasBegun,
    isMuted,
  };
  picture.draw(run, at, seconds, words, rivalNow());
}

picture.jumpTo(run);
requestAnimationFrame(frame);

// Lets a robot show its way, to check the picture without playing.
Object.assign(window, {
  lab: {
    get run() {
      return run;
    },
    play(fingers: readonly Finger[]) {
      unlockSound();
      startOver();
      show = new Show(fingers);
    },
  },
});
