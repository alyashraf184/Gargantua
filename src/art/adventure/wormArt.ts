import type Phaser from 'phaser';
import { GUARDIAN } from '../../config/adventureTuning';
import type { Guardian, GuardianMood } from '../../logic/adventure/guardian';
import type { Point } from '../field';
import { createGlow } from '../glow';
import { DEPTH, type ArtKit, type Moment } from '../kit';
import { polygon } from '../props';
import { Figure } from './figure';
import type { GuardianBody } from './guardianArt';
import type { CreatureLook } from './looks';

const RINGS = 9;
const RADIUS = 38;
const HEAD = { width: 112, height: 96 };
const SPARKS = 10;

type Face = 'awake' | 'roaring' | 'sleepy';

const FACES: Readonly<Partial<Record<GuardianMood, Face>>> = {
  asleep: 'sleepy',
  calm: 'sleepy',
  startled: 'sleepy',
  roaring: 'roaring',
  bursting: 'roaring',
};

/** It is drawn behind the ground, so the ground hides what is still below. */
const BELOW_THE_GROUND = DEPTH.behindLand + 8;
/** How far it stands up out of the ground, compared with its usual height. */
const RISES: Readonly<Partial<Record<GuardianMood, number>>> = {
  asleep: 0.3,
  calm: 0.42,
  sinking: -0.5,
  digging: -0.5,
  shaking: -0.5,
  bursting: 1.45,
  roaring: 1.05,
  dizzy: 0.62,
  startled: 0.45,
};

/** Above zero it looks down. */
const NODS: Readonly<Partial<Record<GuardianMood, number>>> = {
  asleep: 0.25,
  roaring: -0.8,
  bursting: -1.3,
  dizzy: 0.2,
};

/** A huge worm with rings of black crust. Through the gaps you can see the fire inside. */
export class WormBody implements GuardianBody {
  private readonly rings: readonly Figure[];
  private readonly faces: Readonly<Record<Face, Figure>>;
  private readonly glow: Phaser.GameObjects.Image;
  private readonly sparks: readonly Phaser.GameObjects.Image[];
  private rise: number;
  private nod: number;

  constructor(
    private readonly kit: ArtKit,
    private readonly guardian: Guardian,
    look: CreatureLook,
  ) {
    const { scene, stage } = kit;
    const light = Number.parseInt(look.light.slice(1), 16);
    // From the ground up, so that every ring covers the one below it.
    this.rings = Array.from({ length: RINGS }, (_, i) => addRing(kit, look, RADIUS - i * 0.9));
    this.faces = {
      awake: addHead(kit, look, 'awake'),
      roaring: addHead(kit, look, 'roaring'),
      sleepy: addHead(kit, look, 'sleepy'),
    };
    this.glow = stage.addPainted(createGlow(scene, 0xff7a26).setDisplaySize(300, 300), BELOW_THE_GROUND - 1);
    this.sparks = Array.from({ length: SPARKS }, () =>
      stage.addPainted(createGlow(scene, light).setVisible(false), DEPTH.explorer + 3),
    );
    this.rise = RISES[guardian.mood] ?? 0.9;
    this.nod = NODS[guardian.mood] ?? 0;
  }

  pose({ seconds, time }: Moment): Point {
    const { guardian, kit } = this;
    const { x, y, facing, mood, since } = guardian;
    const isStill = kit.isStill();
    const wave = (speed: number, late = 0): number => (isStill ? 0 : Math.sin(time * speed - late));

    // It shoots up much faster than it sinks.
    const speed = mood === 'bursting' ? 22 : mood === 'sinking' ? 6 : 7;
    // After half of the burst it falls back to its usual height.
    const wanted = mood === 'bursting' && since > GUARDIAN.burstSeconds / 2 ? 0.9 : (RISES[mood] ?? 0.9);
    this.rise += (wanted - this.rise) * (1 - Math.exp(-speed * seconds));
    this.nod += ((NODS[mood] ?? 0) - this.nod) * (1 - Math.exp(-9 * seconds));

    this.throwSparks(x, y);
    const isAwake = guardian.isAwake;
    this.glow
      .setVisible(this.rise > 0)
      .setPosition(x, y - 40)
      .setAlpha((isAwake ? 0.5 : 0.22) + wave(3.7) * 0.05);
    if (this.rise <= 0.02) {
      for (const part of [...this.rings, ...Object.values(this.faces)]) part.hide();
      return { x, y };
    }

    const height = this.rise * GUARDIAN.height * 0.72;
    const isDizzy = mood === 'dizzy';
    const swing = isDizzy ? 24 : mood === 'startled' ? 12 : isAwake ? 7 : 2;
    const tempo = isDizzy ? 3.4 : mood === 'startled' ? 11 : 1.5;
    const shake = mood === 'waking' || mood === 'roaring' ? wave(60) * 1.6 : 0;
    const lean = isAwake && !isDizzy ? 11 : 4;
    const at = (t: number): Point => ({
      x: x + shake + wave(tempo, t * 1.6) * swing * t + facing * lean * t * t,
      y: y + 16 - t * (height + 16),
    });
    this.rings.forEach((ring, i) => {
      const t = i / RINGS;
      ring.place({ ...at(t), turn: wave(tempo, t * 1.6) * 0.1 * t });
    });
    const top = at(1);
    const nod = this.nod + (isDizzy ? wave(4.4) * 0.3 : mood === 'calm' ? wave(1.1) * 0.08 : 0);
    const face = FACES[mood] ?? 'awake';
    for (const name of ['awake', 'roaring', 'sleepy'] as const) {
      if (name === face) this.faces[name].place({ x: top.x, y: top.y, turn: nod * facing, scaleX: facing });
      else this.faces[name].hide();
    }
    return { x: top.x, y: top.y - 44 };
  }

  hide(): void {
    for (const part of [...this.rings, ...Object.values(this.faces)]) part.hide();
    for (const light of [this.glow, ...this.sparks]) light.setVisible(false);
  }

  /** Drops of melted rock fly out to both sides when it breaks through the ground. */
  private throwSparks(x: number, y: number): void {
    const { mood, since } = this.guardian;
    this.sparks.forEach((spark, i) => {
      const side = (i / (SPARKS - 1)) * 2 - 1;
      const age = mood === 'bursting' ? since : Infinity;
      const height = (330 - Math.abs(side) * 120) * age - 620 * age ** 2;
      const isFlying = height > -10 && !this.kit.isStill();
      spark
        .setVisible(isFlying)
        .setPosition(x + side * (30 + 120 * age), y - height)
        .setDisplaySize(26, 26)
        .setAlpha(0.9);
    });
  }
}

/** One ring of crust, seen from the side, with a glowing gap below it. */
function addRing(kit: ArtKit, look: CreatureLook, radius: number): Figure {
  const width = radius * 2 + 10;
  const height = radius * 1.2 + 10;
  const [x, y] = [width / 2, height / 2];
  const ring = new Path2D();
  ring.ellipse(x, y, radius, radius * 0.56, 0, 0, Math.PI * 2);
  const plates = new Path2D();
  for (const side of [-0.6, -0.2, 0.25, 0.65]) {
    plates.moveTo(x + side * radius, y - radius * 0.42 * (1 - side ** 2));
    plates.lineTo(x + side * radius * 1.08, y + radius * 0.34);
  }
  return new Figure(kit, {
    width,
    height,
    depth: BELOW_THE_GROUND,
    outline: ring,
    net: plates,
    draw: (context) => {
      context.lineWidth = 4;
      context.strokeStyle = look.outline;
      context.stroke(ring);
      const heat = context.createLinearGradient(0, y - radius * 0.5, 0, y + radius * 0.56);
      heat.addColorStop(0, look.shell[0] ?? look.outline);
      heat.addColorStop(0.55, look.shell[5] ?? look.outline);
      heat.addColorStop(0.8, look.shell[3] ?? look.light);
      heat.addColorStop(1, look.light);
      context.fillStyle = heat;
      context.fill(ring);
      context.lineCap = 'round';
      context.lineWidth = 2.4;
      context.stroke(plates);
      context.beginPath();
      context.ellipse(x, y, radius * 0.93, radius * 0.5, 0, Math.PI * 1.1, Math.PI * 1.75);
      context.lineWidth = 2;
      context.strokeStyle = look.shell[1] ?? look.shine;
      context.stroke();
    },
  });
}

/** A boulder with a mouth like the door of a furnace. It looks to the right. */
function addHead(kit: ArtKit, look: CreatureLook, face: Face): Figure {
  const { width, height } = HEAD;
  const isOpen = face !== 'sleepy';
  const gape = face === 'roaring' ? 16 : 7;
  const skull = new Path2D();
  skull.moveTo(14, 58);
  skull.bezierCurveTo(8, 30, 30, 10, 56, 10);
  skull.bezierCurveTo(80, 10, 100, 24, 103, 44 - gape);
  if (isOpen) skull.lineTo(62, 50);
  skull.lineTo(100, 52 + gape);
  skull.bezierCurveTo(92, 82, 66, 88, 48, 86);
  skull.bezierCurveTo(28, 84, 16, 74, 14, 58);
  skull.closePath();
  const mouth = polygon([[103, 44 - gape], [62, 50], [100, 52 + gape]]);
  const smile = new Path2D();
  smile.moveTo(101, 49);
  smile.quadraticCurveTo(84, 62, 68, 52);
  const teeth = new Path2D();
  for (const x of [76, 87, 97]) {
    const open = (x - 62) / 41;
    teeth.addPath(polygon([[x - 5, 50 - (6 + gape) * open], [x + 4, 50 - (6 + gape) * open - 1], [x, 57 - (6 + gape) * open]]));
    teeth.addPath(polygon([[x - 5, 50 + (2 + gape) * open], [x + 4, 50 + (2 + gape) * open + 1], [x, 43 + (2 + gape) * open]]));
  }
  const cracks = new Path2D();
  for (const [x, y, dx, dy] of [[34, 22, -6, 16], [58, 14, 5, 13], [30, 64, 14, 8], [54, 72, 12, 6]] as const) {
    cracks.moveTo(x, y);
    cracks.lineTo(x + dx * 0.4, y + dy * 0.6);
    cracks.lineTo(x + dx, y + dy);
  }
  return new Figure(kit, {
    width,
    height,
    pivot: { x: 52, y: 56 },
    depth: BELOW_THE_GROUND + 1,
    outline: skull,
    net: isOpen ? teeth : smile,
    draw: (context) => {
      context.lineJoin = 'round';
      context.lineCap = 'round';
      context.lineWidth = 4;
      context.strokeStyle = look.outline;
      context.stroke(skull);
      if (isOpen) {
        const fire = context.createLinearGradient(60, 0, 104, 0);
        fire.addColorStop(0, '#fff6c8');
        fire.addColorStop(0.5, look.shell[4] ?? look.light);
        fire.addColorStop(1, look.shell[3] ?? look.light);
        context.fillStyle = fire;
        context.fill(mouth);
      }
      const crust = context.createLinearGradient(20, 10, 60, 88);
      crust.addColorStop(0, look.shell[1] ?? look.shine);
      crust.addColorStop(0.35, look.shell[5] ?? look.shine);
      crust.addColorStop(1, look.shell[2] ?? look.outline);
      context.fillStyle = crust;
      context.fill(skull);
      context.lineWidth = 2.6;
      context.strokeStyle = look.shell[3] ?? look.light;
      context.stroke(cracks);
      if (isOpen) {
        context.fillStyle = look.shell[0] ?? look.outline;
        context.fill(teeth);
      }
      context.strokeStyle = look.outline;
      context.lineWidth = 3;
      if (face === 'sleepy') {
        context.stroke(smile);
        context.beginPath();
        context.arc(72, 32, 6.5, 0.15 * Math.PI, 0.85 * Math.PI);
        context.stroke();
        return;
      }
      for (const [x, y, size] of [[72, 27, 7], [88, 27, 4.5]] as const) {
        context.beginPath();
        context.arc(x, y, size, 0, Math.PI * 2);
        context.fillStyle = look.light;
        context.fill();
        context.lineWidth = 2.4;
        context.stroke();
        context.beginPath();
        context.arc(x + 1.5, y + 0.5, size * 0.42, 0, Math.PI * 2);
        context.fillStyle = look.outline;
        context.fill();
      }
      context.lineWidth = 4;
      context.beginPath();
      context.moveTo(62, 17);
      context.lineTo(80, 21);
      context.stroke();
    },
  });
}
