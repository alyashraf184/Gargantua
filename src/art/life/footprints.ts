import type Phaser from 'phaser';
import type { Planet } from '../../data/types';
import { css, rgb } from '../color';
import { DEPTH, type ArtKit, type Living, type Moment } from '../kit';

/** The dark of the print, and the edge that catches the light. No entry means that the ground is too hard. */
export const SOILS: Readonly<Partial<Record<Planet['terrain'], { dark: string; light: string }>>> = {
  twilight: { dark: '#3a1826', light: '#ffc890' },
  ice: { dark: '#4a63a0', light: '#ffffff' },
  storm: { dark: '#174a48', light: '#eafff4' },
  deep: { dark: '#4f7ea6', light: '#ffffff' },
  bare: { dark: '#33171a', light: '#ffe2c0' },
  lava: { dark: '#120809', light: '#c8643a' },
  floes: { dark: '#6fa9b4', light: '#ffffff' },
  ash: { dark: '#2c2430', light: '#e8dcd4' },
};

const MOST = 44;
/** After so many seconds, the wind has filled them again. */
const LASTS = 17;
/** One planet has a discovery made of footprints. There, those marks are enough. */
const ROOM_FOR_DISCOVERY = 460;

/** Your steps stay behind you for a while. */
export class Footprints implements Living {
  private readonly marks: { image: Phaser.GameObjects.Image; age: number }[] = [];
  private next = 0;
  private readonly discovery: number | undefined;

  constructor(private readonly kit: ArtKit) {
    const { planet, pictures, scene, stage } = kit;
    this.discovery = planet.targets.find(({ look }) => look === 'footprints')?.x;
    const soil = SOILS[planet.terrain];
    if (!soil) return;
    const name = pictures.paint(16, 8, (pen) => {
      // A sole and a heel, seen from the side and a little from above.
      for (const [color, solid, shift] of [[soil.light, 0.75, 1.1], [soil.dark, 0.9, 0]] as const) {
        pen.fillStyle = css(rgb(color), solid);
        pen.beginPath();
        pen.ellipse(9.4, 3 + shift, 5, 1.7, 0, 0, Math.PI * 2);
        pen.ellipse(2.9, 3 + shift, 1.9, 1.4, 0, 0, Math.PI * 2);
        pen.fill();
      }
    });
    this.marks = Array.from({ length: MOST }, () => ({
      image: stage.addPainted(scene.add.image(0, 0, name).setVisible(false), DEPTH.onLand),
      age: Infinity,
    }));
  }

  update({ seconds, explorer }: Moment): void {
    if (explorer.stepped) this.step(explorer.x, explorer.y, explorer.facing ?? 1);
    for (const mark of this.marks) {
      if (mark.age === Infinity) continue;
      mark.age += seconds;
      const left = 1 - mark.age / LASTS;
      if (left <= 0) mark.age = Infinity;
      mark.image.setVisible(left > 0).setAlpha(Math.min(1, left * 1.8) * 0.72);
    }
  }

  private step(x: number, y: number, facing: -1 | 1): void {
    const { terrain } = this.kit;
    const ground = terrain.groundY(x);
    const isUnderWater = terrain.sea !== undefined && ground > terrain.sea;
    // Not on a ledge, not at the edge of a cliff, and not in the water.
    if (this.marks.length === 0 || Math.abs(ground - y) > 3 || isUnderWater) return;
    const slope = terrain.groundY(x + 7) - terrain.groundY(x - 7);
    if (Math.abs(slope) > 9 || Math.abs(x - (this.discovery ?? Infinity)) < ROOM_FOR_DISCOVERY) return;
    const mark = this.marks[this.next];
    this.next = (this.next + 1) % MOST;
    mark.age = 0;
    mark.image
      .setPosition(x, ground + 2.5)
      .setRotation(Math.atan2(slope, 14))
      .setScale(facing, 1);
  }
}
