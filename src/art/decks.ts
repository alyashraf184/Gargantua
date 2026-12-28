import type Phaser from 'phaser';
import type { Block } from '../data/types';
import { Figure } from './adventure/figure';
import { DeckShape, PROPELLER } from './deckShape';
import { createGlow } from './glow';
import { addTagged } from './honest';
import { DEPTH, type ArtKit, type Living, type Moment } from './kit';

const LAMP = 0xffd890;

/** Metal platforms that hang in the air. Two propellers below each of them keep it there. */
export class Decks implements Living {
  private readonly wheels: readonly { figure: Figure; x: number; y: number; start: number }[];
  private readonly lamps: readonly Phaser.GameObjects.Image[];

  constructor(private readonly kit: ArtKit) {
    const decks = kit.terrain.blocks.filter(({ isDeck }) => isDeck);
    this.wheels = decks.flatMap((deck, i) =>
      addDeck(kit, deck).engines.map((across, k) => ({
        figure: new Figure(kit, { ...PROPELLER, depth: DEPTH.land + 1 }),
        x: deck.x + across,
        y: deck.y + deck.height + PROPELLER.below,
        start: i * 1.3 + k * 0.8,
      })),
    );
    this.lamps = decks.flatMap(({ x, y, width }) =>
      [x + 2, x + width - 2].map((at) =>
        kit.stage.addPainted(createGlow(kit.scene, LAMP, at, y + 12), DEPTH.land + 2).setDisplaySize(64, 64),
      ),
    );
  }

  update({ time }: Moment): void {
    const isStill = this.kit.isStill();
    for (const { figure, x, y, start } of this.wheels) {
      // Seen from the side, a wheel that turns gets narrower and wider again.
      figure.place({ x, y, scaleX: isStill ? 0.9 : Math.cos(time * 9 + start) });
    }
    this.lamps.forEach((lamp, i) => {
      // They blink one after the other, so that you find the next deck from far away.
      const beat = isStill ? 0.6 : Math.max(0, Math.sin(time * 1.6 - i * 0.7)) ** 2;
      lamp.setAlpha(0.35 + 0.55 * beat);
    });
  }
}

function addDeck(kit: ArtKit, { x, y, width, height }: Block): DeckShape {
  const { edge, below } = DeckShape;
  const deck = new DeckShape(width, height);
  addTagged(kit, {
    tag: 'imagined',
    x: x - edge,
    y: y - edge,
    width: width + edge * 2,
    height: height + edge + below,
    depth: DEPTH.land,
    outline: deck.outline,
    net: deck.net,
    draw: (context) => deck.draw(context),
  });
  return deck;
}
