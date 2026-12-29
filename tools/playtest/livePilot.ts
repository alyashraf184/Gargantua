import type { FlightRun } from '../../src/logic/flight/flightRun';
import { PilotBrain } from '../../tests/pilotBrain';
import { Fingers, frames, isBusy } from './fingers';

/** This part runs inside the page, too. It flies the ship with the brain of the robot pilot. */

interface FlightParts {
  run: FlightRun;
  picture: { stage: { isRealityOn: boolean } };
}

export interface FlightReport {
  seconds: number;
  hits: number;
  crashes: number;
  /** All shards from this way that were ever found. */
  shards: number;
}

const flight = (): FlightParts => window.gargantua.game.scene.getScene('Flight') as FlightParts;

/** Flies until the planet is right ahead, and tries again after every crash. */
export async function fly(): Promise<FlightReport> {
  const { run, picture } = flight();
  const fingers = new Fingers();
  const start = performance.now();
  let brain = new PilotBrain(run);
  let plates = run.vitals.hearts;
  let [hits, crashes] = [0, 0];
  for await (const seconds of frames()) {
    if (run.hasArrived) break;
    const { hearts } = run.vitals;
    if (hearts < plates) hits++;
    if (hearts === 0 && plates > 0) {
      crashes++;
      brain = new PilotBrain(run);
    }
    plates = hearts;
    if (isBusy() || run.vitals.isDown) {
      fingers.letGo();
      document.querySelector<HTMLElement>('.bump-card .button--main')?.click();
      continue;
    }
    const { across, upDown, pulse, isHonest } = brain.think(seconds);
    fingers.hold('KeyA', across === -1);
    fingers.hold('KeyD', across === 1);
    fingers.hold('KeyW', upDown === -1);
    fingers.hold('KeyS', upDown === 1);
    if (pulse) fingers.tap('KeyF');
    if (isHonest !== picture.stage.isRealityOn) fingers.tap('KeyR');
  }
  fingers.letGo();
  return { seconds: (performance.now() - start) / 1000, hits, crashes, shards: run.shardsTaken.size };
}
