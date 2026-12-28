import Phaser from 'phaser';
import { createGlow } from '../glow';
import { DEPTH, type ArtKit, type Moment } from '../kit';
import { METAL, plate, polygon } from '../props';
import { Figure } from './figure';
import { BROKEN_LAMP, light, type Machine } from './machines';

const TOWER = { width: 150, height: 286 };
/** From the ground to the middle of the lamp room. */
const LAMP_ROOM = 226;
const BEAM = { length: 760, spread: 210 };
const WARM = 0xffe6a6;

/** A lighthouse for everybody who gets lost in the dark. Its three lamps are gone. */
export class Lighthouse implements Machine {
  isWorking = false;
  private readonly tower: Figure;
  private readonly lamps: Figure;
  private readonly beams: readonly Phaser.GameObjects.Image[];
  private readonly halo: Phaser.GameObjects.Image;
  private readonly door: Phaser.GameObjects.Image;
  /** 0 is dark, 1 is the full light. It comes up slowly. */
  private power = 0;

  constructor(
    private readonly kit: ArtKit,
    private readonly x: number,
    private readonly y: number,
  ) {
    const { scene, stage, pictures } = kit;
    this.tower = addTower(kit);
    this.lamps = addLamps(kit);
    const beam = pictures.paintSoft(BEAM.length / 2, BEAM.spread / 2, paintBeam);
    this.beams = [0, 1].map(() =>
      stage.addPainted(scene.add.image(0, 0, beam).setBlendMode(Phaser.BlendModes.ADD), DEPTH.glowing).setOrigin(0, 0.5),
    );
    this.halo = stage.addPainted(createGlow(scene, WARM).setDisplaySize(560, 560), DEPTH.glowing);
    this.door = stage.addPainted(createGlow(scene, BROKEN_LAMP), DEPTH.glowing);
  }

  update({ seconds, time }: Moment): void {
    const { x, y, kit, isWorking } = this;
    const isStill = kit.isStill();
    const goal = isWorking ? 1 : 0;
    this.power += (goal - this.power) * (1 - Math.exp(-1.4 * seconds));
    this.tower.place({ x, y: y + 6 });
    if (isWorking) this.lamps.place({ x, y: y - LAMP_ROOM });
    else this.lamps.hide();
    // Seen from the side, a beam that turns around gets longer and shorter.
    const turn = isStill ? 1 : Math.cos(time * 0.8);
    this.beams.forEach((beam, i) => {
      const reach = i === 0 ? turn : -turn;
      beam
        .setVisible(this.power > 0.02)
        .setPosition(x, y - LAMP_ROOM)
        .setScale((Math.sign(reach) || 1) * (0.25 + 0.75 * Math.abs(reach)) * 2, 2)
        .setAlpha(this.power * (0.3 + 0.35 * Math.abs(reach)));
    });
    this.halo.setVisible(this.power > 0.02).setPosition(x, y - LAMP_ROOM).setAlpha(this.power * 0.75);
    light(this.door.setPosition(x + 1, y - 66), isWorking, time, isStill);
  }
}

function addTower(kit: ArtKit): Figure {
  const { width, height } = TOWER;
  const middle = width / 2;
  const foot = height - 6;
  const wall = polygon([[middle - 38, foot], [middle - 24, 86], [middle + 24, 86], [middle + 38, foot]]);
  const base = new Path2D();
  base.roundRect(middle - 50, foot - 16, 100, 20, 5);
  const balcony = new Path2D();
  balcony.roundRect(middle - 34, 76, 68, 11, 4);
  const room = new Path2D();
  room.roundRect(middle - 21, 34, 42, 43, 4);
  const roof = polygon([[middle - 29, 36], [middle - 6, 12], [middle + 6, 12], [middle + 29, 36]]);
  const tip = new Path2D();
  tip.arc(middle, 9, 6, 0, Math.PI * 2);
  const door = new Path2D();
  door.moveTo(middle - 13, foot - 16);
  door.lineTo(middle - 13, foot - 38);
  door.arc(middle, foot - 38, 13, Math.PI, 0);
  door.lineTo(middle + 13, foot - 16);
  door.closePath();
  const sockets = new Path2D();
  for (const x of [-12, 0, 12]) sockets.rect(middle + x - 3.5, 68, 7, 6);
  const railing = new Path2D();
  for (let x = -32; x <= 32; x += 8) {
    railing.moveTo(middle + x, 77);
    railing.lineTo(middle + x, 62);
  }
  railing.moveTo(middle - 34, 62);
  railing.lineTo(middle + 34, 62);

  const outline = new Path2D();
  for (const part of [wall, base, balcony, room, roof, tip, door]) outline.addPath(part);
  return new Figure(kit, {
    width,
    height,
    pivot: { x: middle, y: foot },
    depth: DEPTH.targets - 2,
    outline,
    net: railing,
    draw: (context) => {
      const shell = context.createLinearGradient(middle - 36, 0, middle + 36, 0);
      shell.addColorStop(0, '#d8cfd8');
      shell.addColorStop(0.7, '#fff6ea');
      shell.addColorStop(1, '#ffe2cf');
      plate(context, wall, shell);
      context.save();
      context.clip(wall);
      // The stripes bend a little, so the tower looks round.
      for (const [y, tall] of [[100, 32], [164, 34], [230, 30]] as const) {
        const stripe = new Path2D();
        stripe.moveTo(0, y);
        stripe.quadraticCurveTo(middle, y + 13, width, y);
        stripe.lineTo(width, y + tall);
        stripe.quadraticCurveTo(middle, y + tall + 13, 0, y + tall);
        stripe.closePath();
        context.fillStyle = '#d8574c';
        context.fill(stripe);
      }
      context.fillStyle = 'rgba(48, 26, 78, 0.24)';
      context.fillRect(0, 80, middle - 14, height);
      context.restore();
      plate(context, base, METAL.shade);
      plate(context, door, METAL.dark);
      context.fillStyle = METAL.trim;
      context.beginPath();
      context.arc(middle + 7, foot - 28, 2.2, 0, Math.PI * 2);
      context.fill();
      plate(context, room, '#25405f');
      context.fillStyle = METAL.shade;
      context.fill(sockets);
      context.lineWidth = 2;
      context.strokeStyle = METAL.outline;
      context.stroke(railing);
      plate(context, balcony, METAL.shell);
      plate(context, roof, '#d8574c');
      plate(context, tip, METAL.trim);
    },
  });
}

/** The three lamps in their places. */
function addLamps(kit: ArtKit): Figure {
  const bulbs = new Path2D();
  for (const x of [10, 22, 34]) {
    bulbs.moveTo(x + 5.5, 18);
    bulbs.arc(x, 18, 5.5, 0, Math.PI * 2);
  }
  return new Figure(kit, {
    width: 44,
    height: 36,
    depth: DEPTH.glowing + 1,
    outline: bulbs,
    draw: (context) => {
      context.fillStyle = '#fff3cf';
      context.fill(bulbs);
      context.lineWidth = 1.6;
      context.strokeStyle = '#ffc95c';
      context.stroke(bulbs);
    },
  });
}

/** A wedge of light. It starts at the left and gets wider and weaker to the right. */
function paintBeam(context: CanvasRenderingContext2D): void {
  const [width, height] = [BEAM.length / 2, BEAM.spread / 2];
  const image = context.createImageData(width, height);
  for (let row = 0; row < height; row++) {
    for (let column = 0; column < width; column++) {
      const t = (column + 0.5) / width;
      const half = (0.05 + 0.95 * t) * 0.5;
      const side = Math.abs((row + 0.5) / height - 0.5) / half;
      const shine = side < 1 ? (1 - side * side) ** 2 * (1 - t) ** 1.3 : 0;
      image.data.set([255, 236, 184, shine * 255], (row * width + column) * 4);
    }
  }
  context.putImageData(image, 0, 0);
}
