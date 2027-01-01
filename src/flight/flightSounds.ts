import type { GameAudio } from '../audio/gameAudio';
import { FLIGHT } from '../config/flightTuning';
import { ShardRow } from '../logic/adventure/shardRow';
import { flightMood } from '../logic/flight/flightMood';
import type { FlightEvent, FlightRun } from '../logic/flight/flightRun';

/** The engine hums, and a bit more when you push forward. It must never cover the music. */
const ENGINE = { hum: 0.16, push: 0.16, most: 0.42, steps: 25 };

/** Every gate sounds a step higher than the one before, up to the top after this many. */
const GATE_STEPS = 7;

/** What you hear while the ship flies. */
export class FlightSounds {
  private readonly row = new ShardRow();

  constructor(
    private readonly audio: GameAudio,
    run: FlightRun,
  ) {
    audio.setMood(flightMood(run));
    audio.setAmbience('flight');
  }

  /** Call every frame while the ship is flying. */
  fly(seconds: number, run: FlightRun): void {
    const { ship, speed, course } = run;
    this.row.step(seconds);
    this.audio.setMood(flightMood(run));
    const push = Math.max(0, ship.vx / FLIGHT.steerSpeed);
    const level = Math.min(ENGINE.most, (ENGINE.hum + ENGINE.push * push) * (speed / course.speed));
    this.audio.setLoop('thruster', Math.round(level * ENGINE.steps) / ENGINE.steps);
  }

  /** For a break. The heart does not have to beat fast any more. */
  rest(run: FlightRun): void {
    this.engineOff();
    this.audio.setMood({ ...flightMood(run), isInDanger: false });
  }

  engineOff(): void {
    this.audio.setLoop('thruster', 0);
  }

  /** @param stones how many singing stones there are on this way */
  hear(event: FlightEvent, stones: number): void {
    const { audio } = this;
    switch (event.kind) {
      case 'hurt':
        audio.play('hurt');
        audio.play('impact', { strength: 0.35 });
        break;
      case 'down':
        audio.play('impact', { strength: 0.8 });
        audio.play('down');
        break;
      case 'pulse':
        audio.play('pulse');
        if (event.broken.length > 0) audio.play('break');
        if (event.happy > 0) audio.play('jelly-happy');
        break;
      case 'too-tired':
        audio.play('too-tired');
        break;
      case 'shard':
        audio.play('shard', { strength: this.row.next() });
        break;
      case 'beacon':
        audio.singStone(event.index, event.index === stones - 1);
        break;
      case 'comet':
        audio.play(event.what === 'warns' ? 'comet-warning' : 'swoosh');
        break;
      case 'stream':
        audio.play('swoosh');
        break;
      case 'near-miss':
        audio.play('near-miss');
        break;
      case 'gate':
        audio.play('gate', { strength: Math.min(1, event.index / GATE_STEPS) });
        break;
      case 'flare':
        if (event.stage === 'warning') audio.play('siren');
        if (event.stage === 'here') audio.play('flare');
        break;
      case 'radio':
        audio.play('radio');
        break;
      case 'arrived':
        // One run up the harp, and then the great moment of the music.
        audio.play('planet-complete');
        audio.arrive();
        break;
      default:
    }
  }
}
