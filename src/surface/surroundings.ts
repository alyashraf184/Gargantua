import { FarLife } from '../art/life/farLife';
import { Footprints } from '../art/life/footprints';
import { Tufts } from '../art/life/tufts';
import { Wildlife } from '../art/life/wildlife';
import type { ArtKit, Living, Moment } from '../art/kit';
import type { GameAudio } from '../audio/gameAudio';
import { VIEW } from '../config/tuning';
import type { Adventure } from '../data/adventure';
import { clamp01 } from '../logic/ease';

/** From this far away, a small animal is almost too quiet to hear. */
const HEARING = 620;

/**
 * Everything on a planet that is only there to make it feel alive: grass that bends,
 * small animals, giants on the horizon, and your own footprints. It never hurts and
 * never helps, and nobody has to look at it.
 */
export class Surroundings implements Living {
  private readonly parts: readonly Living[];
  private explorerX = 0;

  constructor(
    kit: ArtKit,
    private readonly audio: GameAudio,
  ) {
    const busy = busyPlaces(kit.adventure);
    const { isAirless = false } = kit.planet;
    this.parts = [
      new FarLife(kit),
      new Footprints(kit),
      new Tufts(kit, busy, (x, strength, isStiff) => this.play('rustle', x, isStiff ? 1 : strength * 0.4)),
      // Where there is no air, nobody can hear them.
      new Wildlife(kit, busy, (peep, x) => !isAirless && this.play(peep, x, 0.5)),
    ];
  }

  update(moment: Moment): void {
    this.explorerX = moment.explorer.x;
    for (const part of this.parts) part.update(moment);
  }

  private play(sound: 'rustle' | 'flutter' | 'squeak' | 'hop', x: number, strength: number): void {
    const away = x - this.explorerX;
    const nearness = clamp01(1 - Math.abs(away) / HEARING);
    if (nearness > 0.05) this.audio.play(sound, { strength, side: away / (VIEW.width / 2), nearness });
  }
}

/** Where a mission needs room: machines, things to collect, geysers and doors. */
function busyPlaces(adventure: Adventure | undefined): number[] {
  if (!adventure) return [];
  const { mission, geysers = [], phantomWalls } = adventure;
  return [
    ...mission.steps.flatMap((step) => {
      if (step.do === 'use') return [step.at.x];
      if (step.do === 'collect') return step.spots.map(({ x }) => x);
      return step.do === 'reach' ? [step.x] : [];
    }),
    ...geysers.map(({ x }) => x),
    ...phantomWalls.map(({ x }) => x),
  ];
}
