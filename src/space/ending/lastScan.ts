import { ENDING, SCAN, VIEW } from '../../config/tuning';
import { clamp01 } from '../../logic/ease';
import { el } from '../../ui/dom';
import { lettering } from '../../ui/lettering';
import { HoldInput } from './holdInput';
import { showWords, type Stage } from './stage';

/** The closest point. The dark gets a name. Returns a way to take it away again. */
export async function showName(stage: Stage): Promise<() => void> {
  stage.app.audio.play('name-appears');
  const hide = showWords(
    stage,
    'ending-words--name',
    lettering('GARGANTUA', { className: 'ending-name', animated: !stage.isStill }),
  );
  await stage.director.wait(ENDING.nameSeconds);
  return hide;
}

/** One last scan. The ring goes all the way around the dark circle. */
export async function lastScan(stage: Stage): Promise<void> {
  const { app, director, scene, view } = stage;
  // Covers the whole screen, so the mouse can be held down anywhere.
  const surface = el(
    'div',
    { className: 'ending-scan' },
    el(
      'p',
      { className: 'ending-scan__hint', attributes: { role: 'status' } },
      el('kbd', { text: 'E' }),
      ' Hold to scan, one last time',
    ),
    el('p', { className: 'soft', text: 'or hold the mouse button' }),
  );
  const removeSurface = app.ui.attach(surface);
  const input = new HoldInput(surface, () => app.ui.isMenuOpen);
  const ring = scene.add.graphics();
  const cleanUp = (): void => {
    removeSurface();
    input.dispose();
    ring.destroy();
    app.audio.setLoop('scan', 0);
  };
  stage.onEnd(cleanUp);

  let progress = 0;
  await director.play((seconds) => {
    progress = clamp01(
      progress + (input.isHeld ? seconds / ENDING.scanSeconds : -seconds / SCAN.emptySeconds),
    );
    drawRing(ring, progress);
    app.audio.setLoop('scan', progress);
    view.field.captured = 1 + progress * 0.9; // all captured light glows along
    return progress >= 1;
  });

  app.audio.play('scan-done');
  cleanUp();
  await director.playFor(0.9, (passed) => {
    view.field.captured = 1.9 - passed;
  });
}

function drawRing(ring: Phaser.GameObjects.Graphics, progress: number): void {
  const radius = ENDING.endDarkRadius + 16;
  const from = -Math.PI / 2;
  const x = VIEW.width / 2;
  const y = VIEW.height / 2;
  ring.clear();
  ring.lineStyle(1.5, 0xf8f1e7, 0.25).strokeCircle(x, y, radius);
  if (progress <= 0) return;
  for (const [width, alpha] of [[14, 0.12], [7, 0.24], [3.5, 1]] as const) {
    ring.lineStyle(width, 0xffd9a8, alpha);
    ring.beginPath();
    ring.arc(x, y, radius, from, from + progress * Math.PI * 2);
    ring.strokePath();
  }
}
