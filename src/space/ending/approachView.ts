import { ENDING, VIEW } from '../../config/tuning';
import { darkRadiusAt } from '../../logic/approach';
import { between, ramp } from '../../logic/ease';
import type { RevealState } from '../../logic/endingStory';
import type { Point } from '../../logic/lens';
import { DeepFieldView, type DustColors } from '../deepField';
import { NAMED_STARS } from './namedStars';

/** Which part of the endless sky lies behind Gargantua. */
const HOME_SKY: Point = { x: 420, y: -2600 };

const DUST: DustColors = {
  deep: [0.03, 0.028, 0.08],
  light: [0.13, 0.06, 0.12],
  seam: [0.5, 0.36, 0.44],
};

/** How much of her round window is completely dark. Around it, there have to be stars. */
const IN_THE_WINDOW = 0.47;

/** Turns "how far along are we" into a picture of the sky. */
export class ApproachView {
  readonly field = new DeepFieldView();

  constructor() {
    this.field.dustColors = DUST;
    this.field.lamps = NAMED_STARS.map(({ x, y, size, color }) => ({
      x: x + HOME_SKY.x,
      y: y + HOME_SKY.y,
      size,
      color,
      light: 1,
    }));
    this.showFlight(0, { x: 0, y: 0 });
  }

  /** @param offset how far the ship has steered away from the middle */
  showFlight(seconds: number, offset: Point): void {
    const { field } = this;
    const radius = darkRadiusAt(seconds);
    field.darkRadius = radius;
    field.ringRadius = radius * ENDING.ringRatio;
    // From far away there are only bent stars. The rings come out slowly.
    field.captured = ramp(radius, 16, 90);
    field.pond = 0.6 * ramp(radius, 30, 150);
    // Steering to the right makes everything ahead slide to the left.
    field.lens.x = VIEW.width / 2 - offset.x;
    field.lens.y = VIEW.height / 2 - offset.y;
    field.scroll.x = HOME_SKY.x + offset.x * ENDING.skyParallax;
    field.scroll.y = HOME_SKY.y + offset.y * ENDING.skyParallax;
  }

  /**
   * The same sky, as you see it through the window of Lima's ship.
   *
   * @param share from 0, from her table, to 1, with your nose at the glass and nothing else in the picture
   */
  showWindow(share: number, { x, y, radius: size }: Point & { radius: number }): void {
    const { field } = this;
    const radius = between(size * IN_THE_WINDOW, ENDING.endDarkRadius, share);
    field.darkRadius = radius;
    field.ringRadius = radius * ENDING.ringRatio;
    field.captured = 1;
    field.pond = 0.6;
    field.lens.x = between(x, VIEW.width / 2, share);
    field.lens.y = between(y, VIEW.height / 2, share);
  }

  /** The last look: the dark opens, and the light goes straight again. */
  showReveal({ pond, open, bend, rings }: RevealState): void {
    const { field } = this;
    const radius = ENDING.endDarkRadius;
    field.darkRadius = radius;
    field.ringRadius = radius * ENDING.ringRatio * bend;
    field.pond = 0.6 * pond;
    field.open = open;
    field.captured = rings;
  }
}
