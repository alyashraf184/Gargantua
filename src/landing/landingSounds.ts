import type { GameAudio } from '../audio/gameAudio';
import { LANDING } from '../config/tuning';
import type { Planet } from '../data/types';
import { moodOf } from '../logic/mood';
import type { SaveStore } from '../logic/save';
import { closenessToGround } from './landingCamera';

/** What you hear on the way down. */
export class LandingSounds {
  /** Space is quiet. Closer to the ground you begin to hear the planet. */
  private hearsPlanet = false;

  constructor(
    private readonly audio: GameAudio,
    private readonly planet: Planet,
    { scans, stones }: SaveStore,
  ) {
    // The music of the planet starts up here already. It must not promise voices
    // that are gone again when you step outside.
    audio.setMood(moodOf(planet, scans, stones));
    audio.setAmbience('space');
  }

  fly(isEngineOn: boolean, height: number): void {
    this.audio.setLoop('thruster', isEngineOn ? 1 : 0);
    if (this.hearsPlanet || closenessToGround(height) < 0.1) return;
    this.hearsPlanet = true;
    this.audio.setAmbience(this.planet.terrain, 4);
  }

  engineOff(): void {
    this.audio.setLoop('thruster', 0);
  }

  touchDown(isSafe: boolean, fallSpeed: number): void {
    this.engineOff();
    const strength = Math.min(1, fallSpeed / (LANDING.safeFallSpeed * 4));
    this.audio.play(isSafe ? 'touchdown' : 'bump', { strength });
  }

  /** The small hops after a bump. */
  hop(speed: number): void {
    this.audio.play('bump', { strength: speed / 400 });
  }
}
