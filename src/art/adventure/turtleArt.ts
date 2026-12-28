import type { Guardian, GuardianMood } from '../../logic/adventure/guardian';
import type { Point } from '../field';
import { DEPTH, type ArtKit, type Moment } from '../kit';
import { polygon } from '../props';
import { Figure } from './figure';
import type { GuardianBody } from './guardianArt';
import type { CreatureLook } from './looks';

const SHELL = { width: 200, height: 118 };
/** The middle of the lower edge of the shell. */
const FOOT = { x: 100, y: 100 };
const HEAD = { width: 92, height: 56 };
const LEG = { width: 36, height: 42 };
/** How high the shell is lifted when it stands on its legs. */
const LEG_LENGTH = 20;
const DEPTH_OF_SHELL = DEPTH.explorer - 4;

/** How it holds itself. All numbers glide from one mood to the next. */
interface Stance {
  /** How far its head is out of the shell, from 0 to 1. */
  head: number;
  /** Above zero it looks down. */
  nod: number;
  /** 0 is lying on the ground, and 1 is standing. */
  legs: number;
  /** 1 is its usual height. */
  squash: number;
}

const STANDING: Stance = { head: 1, nod: 0, legs: 1, squash: 1 };
const LYING: Stance = { head: 0.5, nod: 0.3, legs: 0, squash: 1 };

const STANCES: Readonly<Partial<Record<GuardianMood, Stance>>> = {
  asleep: LYING,
  calm: { ...LYING, head: 0.9, nod: 0.1 },
  crouching: { head: 0.5, nod: 0.1, legs: 0.15, squash: 0.86 },
  leaping: { head: 1, nod: -0.25, legs: 0.7, squash: 1.06 },
  roaring: { head: 1, nod: -0.65, legs: 1, squash: 1.03 },
  aiming: { head: 0.7, nod: 0.45, legs: 0.6, squash: 0.94 },
  charging: { head: 0.5, nod: 0.4, legs: 0.6, squash: 0.94 },
  dizzy: { head: 1, nod: 0.15, legs: 0.5, squash: 0.97 },
  startled: { head: 0.1, nod: 0, legs: 0.4, squash: 0.95 },
};

type Face = 'awake' | 'roaring' | 'sleepy';

const FACES: Readonly<Partial<Record<GuardianMood, Face>>> = {
  asleep: 'sleepy',
  calm: 'sleepy',
  startled: 'sleepy',
  roaring: 'roaring',
};

/** A turtle that carries a small glacier on its back. */
export class TurtleBody implements GuardianBody {
  private readonly shell: Figure;
  private readonly faces: Readonly<Record<Face, Figure>>;
  /** The two on the far side first. */
  private readonly legs: readonly Figure[];
  private readonly now: Stance;

  constructor(
    private readonly kit: ArtKit,
    private readonly guardian: Guardian,
    look: CreatureLook,
  ) {
    this.legs = [true, true, false, false].map((isFar) => addLeg(kit, look, isFar));
    this.faces = {
      awake: addHead(kit, look, 'awake'),
      roaring: addHead(kit, look, 'roaring'),
      sleepy: addHead(kit, look, 'sleepy'),
    };
    this.shell = addShell(kit, look);
    this.now = { ...(STANCES[guardian.mood] ?? STANDING) };
  }

  pose({ seconds, time }: Moment): Point {
    const { guardian, kit, now } = this;
    const { x, y, facing, mood, since } = guardian;
    const isStill = kit.isStill();
    const wanted = STANCES[mood] ?? STANDING;
    const share = isStill ? 1 : 1 - Math.exp(-9 * seconds);
    for (const key of ['head', 'nod', 'legs', 'squash'] as const) now[key] += (wanted[key] - now[key]) * share;

    const wave = (speed: number): number => (isStill ? 0 : Math.sin(time * speed));
    const isDizzy = mood === 'dizzy';
    const isShaking = mood === 'waking' || mood === 'crouching' || mood === 'roaring';
    const shake = isShaking ? wave(66) * 1.8 : 0;
    const hop = mood === 'startled' && !isStill ? Math.abs(Math.sin(since * 9)) * 9 : 0;
    const breath = wave(mood === 'asleep' || mood === 'calm' ? 1.4 : 2.6) * 0.012;
    // In a jump, its nose goes up first and comes down first.
    const isRising = mood === 'leaping' ? Math.min(1, since) - 0.5 : 0;
    const tilt = isDizzy ? wave(3.1) * 0.07 : isRising * 0.4 * facing;
    const nod = now.nod + (isDizzy ? wave(4.3) * 0.32 : mood === 'calm' ? wave(1.1) * 0.06 : 0);

    // Everything hangs on the middle of the shell's lower edge.
    const foot = { x: x + shake, y: y - 14 - now.legs * LEG_LENGTH - hop };
    const at = (ahead: number, up: number): Point => {
      const [dx, dy] = [ahead * facing, -up * now.squash];
      return {
        x: foot.x + dx * Math.cos(tilt) - dy * Math.sin(tilt),
        y: foot.y + dx * Math.sin(tilt) + dy * Math.cos(tilt),
      };
    };
    this.shell.place({ ...foot, turn: tilt, scaleX: facing, scaleY: now.squash + breath });

    const neck = at(44 + now.head * 26, 13);
    const face = FACES[mood] ?? 'awake';
    for (const name of ['awake', 'roaring', 'sleepy'] as const) {
      if (name === face) this.faces[name].place({ ...neck, turn: tilt + nod * facing, scaleX: facing });
      else this.faces[name].hide();
    }

    const spread = mood === 'leaping' ? 0.35 : 0;
    [54, -40, 40, -56].forEach((ahead, i) => {
      const isFront = ahead > 0;
      const step = mood === 'charging' ? wave(26 + i) * 0.5 : 0;
      this.legs[i]?.place({
        ...at(ahead, 6),
        turn: (step + (isFront ? -spread : spread)) * facing,
        scaleX: facing,
        scaleY: 0.55 + 0.45 * now.legs,
      });
    });
    return at(78, 34);
  }

  hide(): void {
    this.shell.hide();
    for (const part of [...this.legs, ...Object.values(this.faces)]) part.hide();
  }
}

/** A round back with a row of icy peaks on it. */
function addShell(kit: ArtKit, look: CreatureLook): Figure {
  const { width, height } = SHELL;
  /** The same mountain, smaller and smaller toward the middle of its foot. */
  const mountain = (share: number): Path2D => {
    const at = (x: number, y: number): [number, number] => [
      FOOT.x + (x - FOOT.x) * share,
      FOOT.y - 6 + (y - FOOT.y + 6) * share,
    ];
    const path = new Path2D();
    path.moveTo(...at(12, 92));
    path.quadraticCurveTo(...at(18, 66), ...at(36, 56));
    for (const [x, y] of [[46, 34], [57, 43], [73, 12], [84, 25], [98, 3], [112, 26], [121, 17], [135, 43], [146, 38], [160, 58]]) {
      path.lineTo(...at(x!, y!));
    }
    path.quadraticCurveTo(...at(182, 68), ...at(188, 92));
    path.quadraticCurveTo(...at(100, 112), ...at(12, 92));
    path.closePath();
    return path;
  };
  const caps = new Path2D();
  for (const cap of [
    [[46, 34], [57, 43], [50, 50], [45, 44], [39, 51]],
    [[73, 12], [84, 25], [79, 35], [73, 27], [66, 33]],
    [[98, 3], [112, 26], [104, 34], [98, 24], [90, 32]],
    [[121, 17], [135, 43], [126, 44], [121, 33], [115, 36]],
    [[146, 38], [160, 58], [150, 58], [146, 50], [141, 53]],
  ] as const) {
    caps.addPath(polygon(cap));
  }
  const ridges = new Path2D();
  for (const [x, y, dx] of [[73, 30, -10], [98, 28, 4], [121, 36, 10], [46, 48, -8], [146, 54, 12]] as const) {
    ridges.moveTo(x, y);
    ridges.lineTo(x + dx * 0.5, y + 18);
    ridges.lineTo(x + dx, 88);
  }
  return new Figure(kit, {
    width,
    height,
    pivot: FOOT,
    depth: DEPTH_OF_SHELL,
    outline: mountain(1),
    net: ridges,
    draw: (context) => {
      context.lineJoin = 'round';
      context.lineWidth = 5;
      context.strokeStyle = look.outline;
      context.stroke(mountain(1));
      const bands = [5, 1, 3, 0, 1, 5, 3, 2, 1, 4];
      bands.forEach((color, i) => {
        context.fillStyle = look.shell[color] ?? look.shine;
        context.fill(mountain(1 - (i / bands.length) * 0.94));
      });
      context.save();
      context.clip(mountain(1));
      context.globalAlpha = 0.3;
      context.lineWidth = 2;
      context.strokeStyle = look.outline;
      context.stroke(ridges);
      context.globalAlpha = 1;
      // Darker toward the ground, so that it looks heavy.
      const shade = context.createLinearGradient(0, 40, 0, 104);
      shade.addColorStop(0, 'rgba(10, 16, 40, 0)');
      shade.addColorStop(1, 'rgba(10, 16, 40, 0.45)');
      context.fillStyle = shade;
      context.fillRect(0, 0, width, height);
      context.restore();
      context.fillStyle = look.shell[4] ?? look.shine;
      context.fill(caps);
      context.lineWidth = 1.8;
      context.strokeStyle = look.shine;
      context.stroke(mountain(0.985));
    },
  });
}

/** It looks to the right. Its neck is long, because the shell hides a part of it. */
function addHead(kit: ArtKit, look: CreatureLook, face: Face): Figure {
  const { width, height } = HEAD;
  const isRoaring = face === 'roaring';
  const skull = new Path2D();
  skull.moveTo(2, 20);
  skull.bezierCurveTo(20, 18, 30, 16, 40, 12);
  skull.bezierCurveTo(56, 2, 78, 6, 85, 18);
  if (isRoaring) {
    skull.lineTo(88, 22);
    skull.lineTo(60, 28);
    skull.lineTo(80, 42);
    skull.quadraticCurveTo(60, 54, 44, 42);
  } else {
    skull.quadraticCurveTo(92, 26, 86, 31);
    skull.bezierCurveTo(74, 42, 56, 44, 42, 40);
  }
  skull.bezierCurveTo(30, 42, 16, 42, 2, 42);
  skull.closePath();
  const mouth = new Path2D();
  if (isRoaring) {
    mouth.moveTo(86, 22);
    mouth.lineTo(60, 28);
    mouth.lineTo(79, 41);
  } else {
    mouth.moveTo(87, 28);
    // A small smile while it sleeps.
    mouth.quadraticCurveTo(76, face === 'sleepy' ? 36 : 29, 66, face === 'sleepy' ? 29 : 31);
  }
  return new Figure(kit, {
    width,
    height,
    pivot: { x: 30, y: 30 },
    depth: DEPTH_OF_SHELL - 1,
    outline: skull,
    net: mouth,
    draw: (context) => {
      context.lineJoin = 'round';
      context.lineCap = 'round';
      context.lineWidth = 4;
      context.strokeStyle = look.outline;
      context.stroke(skull);
      const skin = context.createLinearGradient(0, 4, 0, 46);
      skin.addColorStop(0, look.shell[3] ?? look.shine);
      skin.addColorStop(0.5, look.shell[1] ?? look.shine);
      skin.addColorStop(1, look.shell[5] ?? look.shine);
      context.fillStyle = skin;
      context.fill(skull);
      if (isRoaring) {
        context.fillStyle = look.outline;
        context.fill(polygon([[87, 22], [60, 28], [79, 41], [84, 32]]));
      }
      context.lineWidth = 2.6;
      context.stroke(mouth);
      if (face === 'sleepy') {
        context.beginPath();
        context.arc(68, 19, 5.5, 0.15 * Math.PI, 0.85 * Math.PI);
        context.stroke();
        return;
      }
      context.beginPath();
      context.arc(68, 18, 6, 0, Math.PI * 2);
      context.fillStyle = look.light;
      context.fill();
      context.lineWidth = 2;
      context.stroke();
      context.beginPath();
      context.arc(70, 18.5, 2.6, 0, Math.PI * 2);
      context.fillStyle = look.outline;
      context.fill();
      // A heavy brow. It is in a bad mood, after all.
      context.lineWidth = 3.4;
      context.beginPath();
      context.moveTo(59, 9);
      context.lineTo(75, 13.5);
      context.stroke();
    },
  });
}

function addLeg(kit: ArtKit, look: CreatureLook, isFar: boolean): Figure {
  const { width, height } = LEG;
  const leg = new Path2D();
  leg.roundRect(5, 3, 26, 35, [8, 8, 11, 6]);
  const claws = new Path2D();
  for (const x of [13, 20, 27]) {
    claws.moveTo(x, 37);
    claws.lineTo(x, 31);
  }
  return new Figure(kit, {
    width,
    height,
    pivot: { x: width / 2, y: 5 },
    depth: DEPTH_OF_SHELL + (isFar ? -2 : 1),
    outline: leg,
    net: claws,
    draw: (context) => {
      context.lineCap = 'round';
      context.lineWidth = 4;
      context.strokeStyle = look.outline;
      context.stroke(leg);
      context.fillStyle = look.shell[isFar ? 0 : 1] ?? look.shine;
      context.fill(leg);
      context.lineWidth = 2;
      context.stroke(claws);
    },
  });
}
