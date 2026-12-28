import { MOVE } from '../../config/tuning';
import { relativeGravity } from '../../logic/gravity';
import { openWater, waterFrom } from '../../logic/openWater';
import { Agate, type AgateLook } from '../agate';
import type { ArtKit, Moment, WaterArt } from '../kit';
import { addBlocks } from './blocks';
import { BubbleArt } from './bubbles';
import { Depths, type DepthsLook } from './depths';
import { Surface, type SurfaceLook } from './surface';

export interface WaterLook extends DepthsLook, SurfaceLook {
  /** What swims on the water, and what lies on its ground. */
  ice: AgateLook;
  rock: AgateLook;
  /** The light around a stream of bubbles. */
  air: number;
}

/** Everything that belongs to the water of one planet. */
export class Water implements WaterArt {
  private readonly depths: Depths;
  private readonly surface: Surface;
  private readonly bubbles: BubbleArt;

  constructor(kit: ArtKit, look: WaterLook) {
    const { terrain, planet } = kit;
    const water = waterFrom(terrain);
    if (!water) throw new Error(`There is no water on ${planet.name}.`);
    const holes = openWater(terrain);
    const gravity = MOVE.gravityAtOneG * relativeGravity(planet.massEarths.value, planet.radiusEarths.value);
    this.depths = new Depths(kit, look, water, holes);
    addBlocks(kit, { ice: new Agate(look.ice), rock: new Agate(look.rock) });
    this.bubbles = new BubbleArt(kit, look.air);
    this.surface = new Surface(kit, look, holes, gravity);
  }

  lightUp(brightness: number): void {
    this.depths.brightness = brightness;
  }

  splash(x: number, strength: number): void {
    this.surface.splash(x, strength);
  }

  update(moment: Moment): void {
    this.depths.update(moment);
    this.bubbles.update(moment);
    this.surface.update(moment);
  }
}
