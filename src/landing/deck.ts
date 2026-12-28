import type Phaser from 'phaser';
import { DeckShape, PROPELLER } from '../art/deckShape';
import { DETAIL, paintTexture, placePicture } from '../art/paintTexture';

/** Wide enough for a landing far off the lights, and still you can see that it ends. */
const DECK = { width: 1120, height: 54 };
const TURNS = 9;

/** Where there is no ground, the ship comes down on a metal deck that hangs in the air. */
export class LandingDeck {
  private readonly wheels: readonly Phaser.GameObjects.Image[];
  private time = 0;

  constructor(scene: Phaser.Scene) {
    const { width, height } = DECK;
    const { edge, below } = DeckShape;
    const shape = new DeckShape(width, height);
    const size = { width: width + edge * 2, height: height + edge + below, originX: edge + width / 2, originY: edge };
    const key = paintTexture(scene, 'landing-deck', size, (pen) => {
      pen.translate(-size.originX, -size.originY);
      shape.draw(pen);
    });
    scene.add.existing(placePicture(scene, key, size, 0, 0));

    const wheel = { ...PROPELLER, originX: PROPELLER.width / 2, originY: PROPELLER.height / 2 };
    const wheelKey = paintTexture(scene, 'landing-propeller', wheel, (pen) => {
      pen.translate(-wheel.originX, -wheel.originY);
      wheel.draw(pen);
    });
    this.wheels = shape.engines.map((across) =>
      scene.add.existing(placePicture(scene, wheelKey, wheel, across - width / 2, height + PROPELLER.below)),
    );
  }

  /** Seen from the side, a wheel that turns gets narrower and wider again. */
  update(seconds: number, calm: boolean): void {
    this.time += seconds;
    this.wheels.forEach((wheel, i) => {
      wheel.scaleX = (calm ? 0.9 : Math.cos(this.time * TURNS + i * 0.8)) / DETAIL;
    });
  }
}
