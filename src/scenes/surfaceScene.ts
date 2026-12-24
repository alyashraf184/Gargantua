import { MOVE } from '../config/tuning';
import { planetById } from '../data/planets';
import { Terrain } from '../logic/terrain';
import { CameraRig } from '../surface/cameraRig';
import { Explorer } from '../surface/explorer';
import { drawGrayBox } from '../surface/grayBox';
import { Stage } from '../surface/stage';
import { BaseScene, SCENES } from './baseScene';

export interface SurfaceData {
  planetId: string;
}

export class SurfaceScene extends BaseScene {
  private explorer!: Explorer;
  private stage!: Stage;
  private rig!: CameraRig;
  private figure!: Phaser.GameObjects.Rectangle;

  constructor() {
    super(SCENES.surface);
  }

  create({ planetId }: SurfaceData): void {
    const planet = planetById(planetId);
    const terrain = new Terrain(planet.layout);
    this.stage = new Stage(this, () => this.app.settings.values.reducedMotion);
    this.stage.addPainted(drawGrayBox(this, planet, terrain), 0);
    const wire = this.add.graphics().lineStyle(1, 0x9fb4d8, 0.5);
    for (let x = 0; x < planet.layout.width; x += 40) {
      wire.lineBetween(x, terrain.groundY(x), x + 40, terrain.groundY(Math.min(x + 40, planet.layout.width - 1)));
      wire.lineBetween(x, terrain.groundY(x), x + 20, planet.layout.height);
    }
    this.stage.addHonest(wire, 0);
    this.stage.addMeasured(this.add.circle(900, 300, 90, 0xe8734a).setScrollFactor(0.05), 0);

    this.explorer = new Explorer(planet, terrain);
    this.figure = this.add
      .rectangle(0, 0, MOVE.bodyHalfWidth * 2, MOVE.bodyHeight, 0xffffff)
      .setOrigin(0.5, 1);
    this.rig = new CameraRig(this.stage.cameras, planet.layout, this.explorer.walker);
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
    if (keys.takePress('reality')) this.stage.toggleReality();
    this.stage.update(seconds, { x: drawX - this.rig.scrollX, y: drawY - 30 - this.rig.scrollY });
    if (keys.takePress('pause')) this.goTo(SCENES.starMap);
  }
}
