import { CampArt } from '../art/camp/campArt';
import { limaSuit } from '../art/camp/limaSuit';
import type { ArtKit, Moment } from '../art/kit';
import { TEA } from '../config/tuning';
import { CAMPS, campOf, FIRST_TEA, FIRST_TEA_LATE, HAT_ID, keepsakeId, teaId, type Camp } from '../data/camps';
import type { Action, Keys } from '../input/keys';
import { MET_LIMA_ID } from '../logic/save';
import type { Services } from '../services';
import type { Explorer } from './explorer';

/**
 * Whoever presses one of these wants to get up. The others open a window, and then the tea can
 * wait. And Reality View works while you sit, because there is a lot to see: only lines.
 */
const GETS_UP: readonly Action[] = ['left', 'right', 'jump', 'down', 'scan', 'pulse'];

/** What the hands do while somebody drinks tea: nothing. */
export const NO_KEYS: Pick<Keys, 'steer' | 'takePress' | 'isDown'> = {
  steer: () => 0,
  takePress: () => false,
  isDown: () => false,
};

/**
 * Tea at the camp of Lima. You sit down on one of two cushions, the old lamp goes on, and
 * the music plays her song. Nothing can hurt you here. The other cushion stays empty, until
 * you have found her.
 */
export class TeaTime {
  private readonly camp: Camp | undefined;
  private readonly art: CampArt | undefined;
  /** Whoever has found Lima never drinks tea alone again. She came along, and she sits there already. */
  private readonly isTogether: boolean;
  /** Seconds since somebody sat down. Undefined while nobody does. */
  private age: number | undefined;
  /** 0 is standing, and 1 is sitting comfortably. */
  private comfort = 0;
  private hasLetGo = false;
  private untilHeart = 0;
  /** When she gives you what she forgot. Your very first thought here needs a bit more time. */
  private givesAt: number = TEA.givesAfter;

  constructor(
    kit: ArtKit,
    private readonly app: Services,
    /** Says what the explorer thinks. */
    private readonly think: (text: string) => void,
    /** Another heart is back. */
    private readonly mend: () => void,
    /** Something that she forgot has just been picked up. */
    private readonly onGift: () => void,
  ) {
    this.camp = campOf(kit.planet.id);
    const { steps } = app.save;
    this.isTogether = steps.has(MET_LIMA_ID);
    this.art =
      this.camp &&
      new CampArt(
        kit,
        this.camp,
        {
          isLit: this.isTogether || steps.has(teaId(kit.planet.id)),
          isTaken: steps.has(keepsakeId(kit.planet.id)),
          ...(this.isTogether && { lima: limaSuit(steps.has(HAT_ID)) }),
        },
        () => app.audio.play('lima-speaks'),
      );
  }

  /** True from the moment when somebody sits down until they get up. */
  get isOn(): boolean {
    return this.age !== undefined;
  }

  /** 0 is standing, and 1 is sitting comfortably. Changes smoothly. */
  get calm(): number {
    return this.comfort;
  }

  /** Nobody has ever sat here. */
  get isNew(): boolean {
    return this.camp !== undefined && !this.app.save.steps.has(teaId(this.camp.planetId));
  }

  begin(explorer: Explorer): void {
    const { camp, art, app } = this;
    if (!camp || !art || this.isOn) return;
    const isFirstEver = !CAMPS.some(({ planetId }) => app.save.steps.has(teaId(planetId)));
    this.age = 0;
    this.givesAt = isFirstEver ? TEA.givesAfterFirst : TEA.givesAfter;
    this.hasLetGo = false;
    this.untilHeart = TEA.heartEvery;
    explorer.sitAt(camp.x - TEA.seat);
    art.isBusy = true;
    art.lightUp();
    app.save.finishStep(teaId(camp.planetId));
    app.audio.play('kettle');
    app.audio.setTea(true, this.isTogether);
    if (isFirstEver) this.think(this.isTogether ? FIRST_TEA_LATE : FIRST_TEA);
  }

  /** Call while the game goes on. */
  update(seconds: number, keys: Keys): void {
    const goal = this.isOn ? 1 : 0;
    const speed = this.isOn ? TEA.settleSpeed : TEA.riseSpeed;
    this.comfort += (goal - this.comfort) * (1 - Math.exp(-speed * seconds));
    if (this.age === undefined) return;
    const before = this.age;
    this.age += seconds;
    if (before < this.givesAt && this.age >= this.givesAt) this.takeGift();
    this.untilHeart -= seconds;
    if (this.untilHeart <= 0) {
      this.untilHeart = TEA.heartEvery;
      this.mend();
    }
    // The key that was held to sit down has to be let go first, and early presses do not count.
    this.hasLetGo ||= keys.isIdle;
    if (!this.hasLetGo || this.age < TEA.staysSeconds) {
      for (const action of GETS_UP) keys.takePress(action);
      return;
    }
    if (GETS_UP.some((action) => keys.isDown(action))) this.end();
  }

  /** Back on your feet. */
  end(): void {
    if (!this.isOn) return;
    // Whoever gets up early still takes along what lies there.
    if ((this.age ?? 0) < this.givesAt) this.takeGift();
    this.age = undefined;
    if (this.art) this.art.isBusy = false;
    this.app.audio.setTea(false);
  }

  draw(moment: Moment): void {
    this.art?.update(moment);
  }

  private takeGift(): void {
    const { camp, art, app } = this;
    if (!camp || !art?.hasGift) return;
    art.give();
    app.save.finishStep(keepsakeId(camp.planetId));
    app.audio.play('item');
    this.think(camp.keepsake.thought);
    this.onGift();
  }
}
