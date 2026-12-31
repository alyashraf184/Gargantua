import type { MachineLook } from '../../data/adventure';
import { heightOf, type MissionRun } from '../../logic/adventure/missionRun';
import type { ArtKit, Living, Moment } from '../kit';
import { BellTower } from './bellTower';
import { GuideArt, ItemArt } from './itemArt';
import { Launcher } from './launcher';
import { Lighthouse } from './lighthouse';
import { Antenna, WeatherStation, type Machine } from './machines';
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

/** All machines and things to find of a mission. */
export class MissionArt implements Living {
  private readonly machines: { look: MachineLook; x: number; art: Machine }[] = [];
  private readonly items: Living[] = [];

  constructor(
    kit: ArtKit,
    private readonly run: MissionRun,
  ) {
    const { terrain } = kit;
    run.mission.steps.forEach((step, number) => {
      if (step.do === 'use') {
        const { look, at } = step;
        if (this.machines.some((it) => it.look === look && it.x === at.x)) return;
        this.machines.push({ look, x: at.x, art: new MACHINES[look](kit, at.x, heightOf(at, terrain)) });
      }
      if (step.do !== 'collect') return;
      this.items.push(new ItemArt(kit, run, step, number));
      if (step.way?.is === 'guided') this.items.push(new GuideArt(kit, run));
    });
  }

  /** True once a lighthouse shines. */
  get isShining(): boolean {
    return this.machines.some(({ look, art }) => look === 'lighthouse' && art.isWorking);
  }

  update(moment: Moment): void {
    const { mission, done } = this.run;
    for (const { look, x, art } of this.machines) {
      art.isWorking = !mission.steps.some(
        (step, i) => i >= done && step.do === 'use' && step.look === look && step.at.x === x,
      );
      art.update(moment);
    }
    for (const it of this.items) it.update(moment);
  }
}
