import Phaser from 'phaser';
import { createShip, type Ship } from '../art/ship';
import { VIEW } from '../config/tuning';
import { systemOf } from '../data/planets';
import type { Planet } from '../data/types';
import { between, ramp } from '../logic/ease';
import { ARRIVAL, starRadiusFrom } from './arrival';
import { addDeepField, DeepFieldView } from './deepField';
import { Marble } from './marble';
import { mixDust, OPEN_SPACE, SKY_NEAR } from './skyColors';
import { addStarDisc } from './starDisc';
import { drawWake } from './wake';

const { star: STAR_PLACE, planet: PLANET_PLACE, planetRadius: PLANET_RADIUS } = ARRIVAL;
/** How much longer the stars get at full speed. */
const LONGEST_TRAIL = 40;
/** The ship is painted standing up, about 110 high. Here it is smaller and lies on its side. */
const SHIP_SCALE = 0.56;
const SHIP_MIDDLE = 55 * SHIP_SCALE;
const WAKE_PIECES = 26;
/** How much sky flies by in total, in pixels. */
const SKY_LENGTH = 950;

/**
 * The trip from the map to a planet. The whole picture depends on a single
 * number: how much of the trip is done. So a still picture of any moment is
 * free, and that is what players with reduced motion get to see.
 */
export class TravelPicture {
  private readonly view = new DeepFieldView();
  private readonly planet: Marble;
  private readonly star: Phaser.GameObjects.Shader;
  private readonly ship: Ship;
  private readonly wake: Phaser.GameObjects.Graphics;

  constructor(
    scene: Phaser.Scene,
    private readonly destination: Planet,
    isStill: boolean,
  ) {
    this.view.twinkle = 0;
    addDeepField(scene, this.view);
    const kelvin = systemOf(destination).starTemperatureK.value;
    this.star = addStarDisc(scene, STAR_PLACE, starRadiusFrom(destination), kelvin, () => isStill);
    this.planet = new Marble(scene, destination, PLANET_PLACE, 1);
    this.planet.spin = isStill ? 0 : 0.05;
    this.wake = scene.add.graphics().setBlendMode(Phaser.BlendModes.ADD);
    this.ship = createShip(scene, { style: 'painted', calm: () => isStill })
      .setScale(SHIP_SCALE)
      .setLegs(0)
      .setPilot(true)
      .setStarlight(0xffc9a0, 'left', 0.7);
    this.show(0);
  }

  /** @param share 0 at the start of the trip, 1 at the end. */
  show(share: number): void {
    // Speed goes up, stays high for a while, and comes down again.
    const speed = ramp(share, 0.02, 0.3) * (1 - ramp(share, 0.56, 0.95));
    const nearness = ramp(share, 0.5, 1);

    this.view.scroll.x = SKY_LENGTH * ramp(share, 0, 1);
    this.view.stretch = 1 + (LONGEST_TRAIL - 1) * speed * speed;
    this.view.dust = 1.15 + 0.85 * speed;
    this.view.stars = 1 + 0.5 * speed;
    const colors = ramp(share, 0.3, 0.72);
    this.view.dustColors = mixDust(OPEN_SPACE, SKY_NEAR[this.destination.terrain], colors);

    // The planet and its star come in from the right.
    const slide = (1 - nearness) ** 2;
    this.planet.fade = ramp(share, 0.5, 0.6);
    this.planet.setRadius(between(4, PLANET_RADIUS, nearness ** 2.2));
    this.planet.shader.setPosition(
      between(PLANET_PLACE.x, 1010, slide),
      between(PLANET_PLACE.y, 372, slide),
    );
    this.star.setPosition(STAR_PLACE.x + slide * 620, STAR_PLACE.y + slide * 60);
    this.planet.lightFrom(this.star);

    // The ship drifts forward a little, and bobs as if it were floating.
    const x = between(250, 470, ramp(share, 0, 0.85));
    const y = VIEW.height * 0.52 + Math.sin(share * Math.PI * 3) * 7;
    this.ship
      .setPosition(x - SHIP_MIDDLE, y)
      .setRotation(Math.PI / 2 + Math.cos(share * Math.PI * 3) * 0.03)
      .setFlame(0.45 + 0.55 * speed);
    const piece = (60 + 330 * speed) / WAKE_PIECES;
    const wake = Array.from({ length: WAKE_PIECES + 1 }, (_, i) => ({ x: x - 30 - i * piece, y }));
    drawWake(this.wake, wake, 0.35 + 0.65 * speed);
  }
}
