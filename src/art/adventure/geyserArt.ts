import type Phaser from 'phaser';
import { GEYSER } from '../../config/adventureTuning';
import type { Geysers, Vent } from '../../logic/adventure/geysers';
import type { AgateLook } from '../agate';
import { addVent, Fountain, VENT_HEIGHT } from '../fountain';
import { createGlow } from '../glow';
import { DEPTH, type ArtKit, type Living, type Moment } from '../kit';

const BUBBLES = 9;

export interface GeyserLook {
  vent: AgateLook;
  drops: readonly [string, string, string];
  glow: number;
}

interface Drawn {
  vent: Vent;
  fountain: Fountain;
  bubbles: readonly Phaser.GameObjects.Image[];
  y: number;
}

/** Geysers that throw you into the air. They bubble first, so that you can get ready. */
export class GeyserArt implements Living {
  private readonly drawn: readonly Drawn[];

  constructor(
    private readonly kit: ArtKit,
    geysers: Geysers,
    look: GeyserLook,
  ) {
    const { terrain, planet, stage, scene } = kit;
    // The one that can be scanned brings its own hill.
    const isTarget = (x: number): boolean => planet.targets.some((it) => it.look === 'geyser' && Math.abs(it.x - x) < 80);
    this.drawn = geysers.vents.map((vent) => {
      const { x, height } = vent.plan;
      const y = terrain.groundY(x) - VENT_HEIGHT;
      if (!isTarget(x)) addVent(kit, look.vent, x, terrain.groundY(x));
      return {
        vent,
        y,
        fountain: new Fountain(kit, { x, y }, { height, seconds: GEYSER.spraySeconds, drops: 90, colors: look.drops }),
        bubbles: Array.from({ length: BUBBLES }, () =>
          stage.addPainted(createGlow(scene, look.glow).setVisible(false), DEPTH.targets + 1),
        ),
      };
    });
  }

  update({ time }: Moment): void {
    const isStill = this.kit.isStill();
    for (const { vent, y, fountain, bubbles } of this.drawn) {
      const { stage, since, plan } = vent;
      // The last drops still fall while the geyser is quiet again.
      const sprayed = stage === 'spraying' ? since : stage === 'quiet' ? since + GEYSER.spraySeconds : Infinity;
      fountain.update(sprayed);
      const power = stage === 'bubbling' ? Math.min(1, since / GEYSER.bubbleSeconds) : 0;
      bubbles.forEach((bubble, i) => {
        // Spread out evenly, so that one of them is always on its way up.
        const hop = isStill ? 0.5 : (time * 1.9 + i * 0.618) % 1;
        const size = 20 + 40 * power * (1 - hop);
        bubble
          .setVisible(power > 0)
          .setPosition(plan.x + Math.sin(i * 2.4) * 15, y - hop * (14 + 60 * power))
          .setDisplaySize(size, size)
          .setAlpha(0.9 * (1 - hop * 0.6));
      });
    }
  }
}
