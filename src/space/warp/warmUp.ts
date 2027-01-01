import Phaser from 'phaser';
import { WARP_GLSL } from './warpGlsl';

/** The same name and the same program as in the real flight. Then the graphics card knows it already. */
export const WARP_PROGRAM = { name: 'Warp', fragmentSource: WARP_GLSL } as const;

/** What Phaser has, but does not write down in its types. */
interface Renderer {
  gl: WebGLRenderingContext;
  parallelShaderCompileExtension: unknown;
}

/**
 * A graphics card needs more than a second to get ready for a picture as big as the one of the
 * warp. Usually the whole game stops for that. So we ask for it while you still look at the map,
 * and the graphics card works on it next to everything else.
 *
 * A browser that cannot do that gets ready later, when the flight begins.
 */
export function warmUpWarp(scene: Phaser.Scene): void {
  const renderer = scene.game.renderer as unknown as Renderer;
  if (!renderer.gl) return;
  renderer.parallelShaderCompileExtension ??= renderer.gl.getExtension('KHR_parallel_shader_compile');
  if (!renderer.parallelShaderCompileExtension) return;
  // Two pixels in a corner, far behind the sky of the map.
  scene.add.shader({ ...WARP_PROGRAM, initialUniforms: { uSize: [1, 1] } }, 1, 1, 2, 2).setDepth(-1000);
  // Only the next picture may go on without waiting. Everything else in the game is worth a wait.
  const config = scene.game.config as { skipUnreadyShaders: boolean };
  config.skipUnreadyShaders = true;
  scene.game.events.once(Phaser.Core.Events.POST_RENDER, () => (config.skipUnreadyShaders = false));
}
