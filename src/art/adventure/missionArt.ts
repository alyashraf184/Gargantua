import type Phaser from 'phaser';
import type { MachineLook } from '../../data/adventure';
import { heightOf, type MissionRun } from '../../logic/adventure/missionRun';
import { createGlow } from '../glow';
import { DEPTH, type ArtKit, type Living, type Moment } from '../kit';
import { METAL } from '../props';
import { Handwork } from '../handwork';
import { BellTower } from './bellTower';
import { CarriedParts } from './carriedParts';
import { GuideArt, ItemArt } from './itemArt';
import { Launcher } from './launcher';
import { Lighthouse } from './lighthouse';
import { Antenna, LAMP, WeatherStation, type Machine } from './machines';
import { Pump, Telescope } from './moreMachines';
import { Seismograph } from './seismograph';
import { Windmill } from './windmill';
import { WindMeter } from './windMeter';

const MACHINES: Readonly<Record<MachineLook, new (kit: ArtKit, x: number, y: number) => Machine>> = {
  'weather-station': WeatherStation,
  antenna: Antenna,
  telescope: Telescope,
  pump: Pump,
  windmill: Windmill,
  lighthouse: Lighthouse,
  sunshade: Launcher,
  'bell-tower': BellTower,
  seismograph: Seismograph,
  'wind-meter': WindMeter,
};

const WAKES_SECONDS = 1.5;

/** A soft light spreads out from a machine in the moment when it works again. */
class WakingLight {
  private readonly glow: Phaser.GameObjects.Image;
  private readonly ring: Phaser.GameObjects.Image;
  private wasWorking: boolean | undefined;
  private age = Infinity;

  constructor(private readonly kit: ArtKit, { x, y }: { x: number; y: number }) {
    const { scene, stage, pictures } = kit;
    this.glow = stage.addPainted(createGlow(scene, LAMP, x, y - 76).setVisible(false), DEPTH.targets - 1);
    const picture = pictures.paint(200, 200, (context) => {
      context.beginPath();
      context.arc(100, 100, 94, 0, Math.PI * 2);
      context.lineWidth = 3;
      context.strokeStyle = METAL.lamp;
      context.stroke();
    });
    this.ring = stage.addPainted(scene.add.image(x, y - 76, picture).setVisible(false), DEPTH.targets + 3);
  }

  update({ seconds }: Moment, isWorking: boolean): void {
    // What was repaired on an earlier visit is awake already.
    if (isWorking && this.wasWorking === false) this.age = 0;
    this.wasWorking = isWorking;
    this.age += seconds;
    const t = this.age / WAKES_SECONDS;
    const isOn = t < 1;
    const size = 200 + 320 * Math.min(1, t * 1.6);
    this.glow.setVisible(isOn).setDisplaySize(size, size).setAlpha(isOn ? 0.8 * Math.min(1, t * 9) * (1 - t) : 0);
    const isRingOn = isOn && !this.kit.isStill();
    this.ring.setVisible(isRingOn).setScale(0.3 + 1.3 * (1 - (1 - Math.min(1, t)) ** 3)).setAlpha(isOn ? 0.7 * (1 - t) ** 2 : 0);
  }
}

/** All machines and things to find of a mission. */
export class MissionArt implements Living {
  private readonly machines: { look: MachineLook; x: number; art: Machine; wakes: WakingLight }[] = [];
  private readonly items: Living[] = [];

  constructor(
    kit: ArtKit,
    private readonly run: MissionRun,
  ) {
    const { terrain } = kit;
    run.mission.steps.forEach((step, number) => {
      if (step.do === 'use') {
        const { look, at } = step;
        const spot = { x: at.x, y: heightOf(at, terrain) };
        const before = run.mission.steps[number - 1];
        // Mirrors and bells stay where they are. Everything else is in the backpack now.
        const isCarried = before?.do === 'collect' && before.way?.is !== 'turned' && before.way?.is !== 'hanging';
        if (isCarried) this.items.push(new CarriedParts(kit, before.look, before.spots.length, spot, () => run.done === number));
        if (this.machines.some((it) => it.look === look && it.x === at.x)) return;
        this.machines.push({ look, x: at.x, art: new MACHINES[look](kit, spot.x, spot.y), wakes: new WakingLight(kit, spot) });
      }
      if (step.do !== 'collect') return;
      this.items.push(new ItemArt(kit, run, step, number));
      if (step.way?.is === 'guided') this.items.push(new GuideArt(kit, run));
    });
    this.items.push(new Handwork(kit));
  }

  /** True once a lighthouse shines. */
  get isShining(): boolean {
    return this.machines.some(({ look, art }) => look === 'lighthouse' && art.isWorking);
  }

  update(moment: Moment): void {
    const { mission, done } = this.run;
    for (const { look, x, art, wakes } of this.machines) {
      art.isWorking = !mission.steps.some(
        (step, i) => i >= done && step.do === 'use' && step.look === look && step.at.x === x,
      );
      art.update(moment);
      wakes.update(moment, art.isWorking);
    }
    for (const it of this.items) it.update(moment);
  }
}
