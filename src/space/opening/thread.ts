import Phaser from 'phaser';
import { clamp01, ramp } from '../../logic/ease';
import { goesOutAt, LIGHTS_AT } from '../../logic/opening';
import { pathLight, PATH_END } from '../../logic/spiral';
import { hiddenFrom, pathBetween, seenFrom, type Look, type Place } from '../../logic/voyage';

const GOLD = 0xffd08a;
/** From wide and faint to thin and clear. */
const THREADS = [[10, 0.03], [5, 0.07], [1.5, 0.6]] as const;
const STEPS = 26;
/** How long the thread needs from one light to the next, and how quickly it is gone again. */
const SPINS = { seconds: 0.9, goes: 0.5 };
/** Right in front of the camera, it would only be a wide stripe. So it begins a bit further away. */
const CLOSE = 0.045;
/** The end of it is closer than everything else. It only begins when the camera is far enough away. */
const TAIL = { after: 1.5, close: 0.3 };
const LAST = LIGHTS_AT.length - 1;

/** The thread of light from planet to planet. It hangs in space, so it turns and grows with everything else. */
export class Thread {
  private readonly lines: Phaser.GameObjects.Graphics;
  private readonly pieces: readonly { from: number; points: readonly Place[] }[];

  constructor(scene: Phaser.Scene) {
    this.lines = scene.add.graphics().setBlendMode(Phaser.BlendModes.ADD);
    const pieces = LIGHTS_AT.slice(0, LAST).map((_, index) => ({ from: index, points: pathBetween(index, index + 1, STEPS) }));
    this.pieces = [...pieces, { from: LAST, points: pathBetween(LAST, PATH_END, STEPS) }];
  }

  update(age: number, camera: Place, look: Look): void {
    const { lines } = this;
    lines.clear();
    const isHidden = hiddenFrom(camera, look);
    for (const { from, points } of this.pieces) {
      const isTail = from === LAST;
      const begins = LIGHTS_AT[Math.min(LAST, from + 1)] + (isTail ? TAIL.after : -0.1);
      const spun = ramp(age, begins, begins + SPINS.seconds);
      const light = spun > 0 ? 1 - ramp(age, goesOutAt(Math.min(LAST, from + 1)), goesOutAt(Math.min(LAST, from + 1)) + SPINS.goes) : 0;
      if (light <= 0) continue;
      const places = points.map((point) => seenFrom(camera, look, point));
      for (let i = 1; i <= STEPS * spun; i++) {
        const [a, b] = [places[i - 1], places[i]];
        if (!a || !b || isHidden(b, points[i].z)) continue;
        const far = points[i].z - camera.z;
        const close = isTail ? TAIL.close : CLOSE;
        const seen = light * clamp01((far / points[i].z - close) / close) * (isTail ? pathLight(LAST + ((PATH_END - LAST) * i) / STEPS) : 1);
        if (seen <= 0) continue;
        for (const [width, solid] of THREADS) lines.lineStyle(width, GOLD, solid * seen).lineBetween(a.x, a.y, b.x, b.y);
      }
    }
  }
}
