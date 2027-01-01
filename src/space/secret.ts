import type Phaser from 'phaser';
import type { GameAudio } from '../audio/gameAudio';
import { STAR_MAP } from '../config/tuning';
import type { Point } from '../logic/lens';
import { crossfade } from './crossfade';
import type { DeepFieldView } from './deepField';
import { MAP_DEPTHS } from './systemView';
import { Veil } from './veil';

/** What the sky around the dark spot looks like. */
const BENT_SKY = {
  ringRadius: STAR_MAP.secretRingRadius,
  darkRadius: STAR_MAP.secretDarkRadius,
  captured: 1,
  pond: 0.5,
};

/** For players who have been there before: it is simply there, from the start. */
export function placeSecret(view: DeepFieldView, spot: Point): void {
  Object.assign(view.lens, spot);
  Object.assign(view, BENT_SKY);
}

interface SecretHooks {
  /** Dim the words on the map, and bring them back. */
  setHushed(isHushed: boolean): void;
  /** The place can be picked from now on. */
  onShown(): void;
}

/**
 * What happens on the map once everything has been scanned. The light goes
 * down, the stars in the quietest corner of the sky begin to bend, and there
 * is a dark spot that was not there before. Nobody says what it is.
 */
export function discoverSecret(
  scene: Phaser.Scene,
  audio: GameAudio,
  view: DeepFieldView,
  spot: Point,
  isStill: boolean,
  hooks: SecretHooks,
): void {
  const { secretDelaySeconds, secretAppearSeconds } = STAR_MAP;
  const veil = new Veil(scene, spot, [70, 380]);
  veil.shader.setDepth(MAP_DEPTHS.veil);
  const wait = (seconds: number, then: () => void): void => {
    scene.time.delayedCall(seconds * 1000, then);
  };
  Object.assign(view.lens, spot);

  wait(secretDelaySeconds, () => {
    hooks.setHushed(true);
    audio.play('star-map-secret');
    scene.tweens.add({ targets: veil, dark: 0.82, duration: 1200, ease: 'Sine.easeInOut' });

    if (isStill) {
      crossfade(scene, secretAppearSeconds, () => placeSecret(view, spot));
    } else {
      scene.tweens.add({
        targets: view,
        ...BENT_SKY,
        delay: 500,
        duration: secretAppearSeconds * 1000 - 500,
        ease: 'Sine.easeInOut',
      });
    }
  });

  wait(secretDelaySeconds + secretAppearSeconds + 0.3, () => {
    hooks.setHushed(false);
    hooks.onShown();
    scene.tweens.add({ targets: veil, dark: 0, duration: 1600, ease: 'Sine.easeInOut' });
  });
}
