import type { ArtKit, WorldArt } from '../art/kit';
import { STONES } from '../config/tuning';
import { isChorus, stoneId, StoneTouch } from '../logic/stones';
import type { Services } from '../services';

/** Lets the tall stones of a planet wake up, sing, and stay awake. */
export class Singers {
  private readonly touch: StoneTouch;
  /** How much of the sky the stones have won, from 0 to 1. */
  private won = 0;
  private readonly app: Pick<Services, 'audio' | 'save'>;

  /** @param think says what the explorer thinks about it. */
  constructor(
    private readonly kit: ArtKit,
    private readonly world: WorldArt,
    app: Services,
    private readonly think: (text: string) => void,
  ) {
    this.app = app;
    const { planet, terrain } = kit;
    this.touch = new StoneTouch(planet.layout.stones, terrain);
    planet.layout.stones.forEach((_, index) => {
      if (app.save.stones.has(stoneId(planet, index))) world.stones.setAwake(index);
    });
  }

  listen(spot: { x: number; y: number }): void {
    const { audio, save } = this.app;
    const { planet } = this.kit;
    const index = this.touch.update(spot.x, spot.y);
    if (index === undefined) return;

    this.world.stones.sing(index);
    const id = stoneId(planet, index);
    const isNew = !save.stones.has(id);
    if (isNew) {
      if (save.stones.size === 0) this.think('Did that stone just sing?');
      save.wakeStone(id);
    }
    const isLast = isNew && isChorus(planet, save.stones);
    audio.singStone(index, isLast);
    if (isLast) {
      planet.layout.stones.forEach((_, other) => this.world.stones.sing(other));
      this.think('All five! And they are singing the song of Lima.');
    }
  }

  /**
   * The sky slowly answers once all stones are awake. Call every frame.
   *
   * @param dusk in the dark of a big moment, everybody sees a part of that answer
   */
  update(seconds: number, dusk = 0): void {
    const goal = isChorus(this.kit.planet, this.app.save.stones) ? 1 : 0;
    const step = seconds / STONES.chorusSeconds;
    this.won += Math.max(-step, Math.min(step, goal - this.won));
    this.world.chorus.strength = Math.max(this.won, dusk * STONES.inTheDark);
  }
}
