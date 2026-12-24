import { MOVE } from '../config/tuning';
import { planetById } from '../data/planets';
import { Terrain } from '../logic/terrain';
import { CameraRig } from '../surface/cameraRig';
import { Explorer } from '../surface/explorer';
import { drawGrayBox } from '../surface/grayBox';
import { BaseScene, SCENES } from './baseScene';

export interface SurfaceData {
  planetId: string;
}

export class SurfaceScene extends BaseScene {
  private explorer!: Explorer;
  private rig!: CameraRig;
  private figure!: Phaser.GameObjects.Rectangle;

  constructor() {
    super(SCENES.surface);
  }

  create({ planetId }: SurfaceData): void {
    const planet = planetById(planetId);
    const terrain = new Terrain(planet.layout);
    drawGrayBox(this, planet, terrain);

    this.explorer = new Explorer(planet, terrain);
    this.figure = this.add
      .rectangle(0, 0, MOVE.bodyHalfWidth * 2, MOVE.bodyHeight, 0xffffff)
      .setOrigin(0.5, 1);
    this.rig = new CameraRig([this.cameras.main], planet.layout, this.explorer.walker);
    this.reveal();
  }

  override update(_time: number, delta: number): void {
    const { keys } = this.app;
    const seconds = delta / 1000;
    this.explorer.update(seconds, keys);
    const { drawX, drawY, walker } = this.explorer;
    this.figure.setPosition(drawX, drawY);
    const walking = Math.abs(walker.vx) > 20 ? walker.facing : 0;
    this.rig.follow({ x: drawX, y: drawY }, walking, seconds);
    if (keys.takePress('pause')) this.goTo(SCENES.starMap);
  }
}
