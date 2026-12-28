import type Phaser from 'phaser';
import type { ItemLook, MachineLook } from '../../data/adventure';
import { heightOf, type MissionRun } from '../../logic/adventure/missionRun';
import type { Point } from '../field';
import { createGlow } from '../glow';
import { DEPTH, glowDepth, type ArtKit, type Living, type Moment } from '../kit';
import { BellTower } from './bellTower';
import type { Figure } from './figure';
import { addBell, addBlade, addCoolingCell, addCup, addFoil, addHorn, addLamp, addMirror, addPowerCell } from './items';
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

const ITEMS: Readonly<Record<ItemLook, { add: (kit: ArtKit) => Figure; glow: number }>> = {
  'power-cell': { add: addPowerCell, glow: LAMP },
  mirror: { add: addMirror, glow: 0xffd27a },
  'cooling-cell': { add: addCoolingCell, glow: 0x9be4ff },
  blade: { add: addBlade, glow: 0xffd8a0 },
  lamp: { add: addLamp, glow: 0xffdf96 },
  foil: { add: addFoil, glow: 0xffcf78 },
  bell: { add: addBell, glow: 0xffe08c },
  horn: { add: addHorn, glow: 0xffc86a },
  cup: { add: addCup, glow: 0xffd8a0 },
};

/** A thing to pick up, floating above its spot. */
interface Item {
  step: number;
  index: number;
  figure: Figure;
  glow: Phaser.GameObjects.Image;
  spot: Point;
}

/** All machines and things to find of a mission. */
export class MissionArt implements Living {
  private readonly machines: { look: MachineLook; x: number; art: Machine }[] = [];
  private readonly items: Item[] = [];

  constructor(
    private readonly kit: ArtKit,
    private readonly run: MissionRun,
  ) {
    const { terrain, scene, stage } = kit;
    run.mission.steps.forEach((step, number) => {
      if (step.do === 'use') {
        const { look, at } = step;
        if (this.machines.some((it) => it.look === look && it.x === at.x)) return;
        this.machines.push({ look, x: at.x, art: new MACHINES[look](kit, at.x, heightOf(at, terrain)) });
      }
      if (step.do !== 'collect') return;
      const { add, glow } = ITEMS[step.look];
      step.spots.forEach((spot, index) => {
        this.items.push({
          step: number,
          index,
          figure: add(kit),
          glow: stage.addPainted(createGlow(scene, glow).setDisplaySize(130, 130), glowDepth(kit, DEPTH.targets + 1)),
          spot: { x: spot.x, y: heightOf(spot, terrain) - 40 },
        });
      });
    });
  }

  /** True once a lighthouse shines. */
  get isShining(): boolean {
    return this.machines.some(({ look, art }) => look === 'lighthouse' && art.isWorking);
  }

  update(moment: Moment): void {
    const { mission, done, collected } = this.run;
    for (const { look, x, art } of this.machines) {
      art.isWorking = !mission.steps.some(
        (step, i) => i >= done && step.do === 'use' && step.look === look && step.at.x === x,
      );
      art.update(moment);
    }
    this.items.forEach(({ step, index, figure, glow, spot }, i) => {
      const isThere = step === done && !collected.has(index);
      glow.setVisible(isThere);
      if (!isThere) {
        figure.hide();
        return;
      }
      const isStill = this.kit.isStill();
      const bob = isStill ? 0 : Math.sin(moment.time * 2 + i * 2) * 5;
      const shine = isStill ? 0.5 : 0.45 + 0.15 * Math.sin(moment.time * 3 + i);
      figure.place({ x: spot.x, y: spot.y + bob });
      glow.setPosition(spot.x, spot.y + bob).setAlpha(shine);
    });
  }
}
