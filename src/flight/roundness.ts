/**
 * Turns a flat picture into a ball: bright toward the star, which is far ahead on
 * the right, and dark on the other side. Only paints where there is something already.
 *
 * @param night how dark the far side gets, from 0 to 1
 */
export function makeRound(context: CanvasRenderingContext2D, middle: number, radius: number, night: number): void {
  const [x, y] = [middle + radius * 0.5, middle - radius * 0.24];
  const light = context.createRadialGradient(x, y, 0, x, y, radius * 1.72);
  light.addColorStop(0, 'rgba(255, 238, 212, 0.34)');
  light.addColorStop(0.3, 'rgba(255, 238, 212, 0)');
  for (const [at, share] of [[0.42, 0], [0.62, 0.34], [0.82, 0.78], [1, 1]] as const) {
    light.addColorStop(at, `rgba(9, 5, 22, ${share * night})`);
  }
  context.save();
  context.globalCompositeOperation = 'source-atop';
  context.fillStyle = light;
  context.fillRect(0, 0, middle * 2, middle * 2);
  context.restore();
}
