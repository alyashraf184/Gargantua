import Phaser from 'phaser';
import { registerFilter } from './cameraFilter';

/** Makes the air above hot ground tremble, by bending the picture a tiny bit. */

const NODE_NAME = 'FilterHeat';

const FRAGMENT_SOURCE = `
#pragma phaserTemplate(shaderName)
precision highp float;

uniform sampler2D uMainSampler;
uniform vec2 uSize;
uniform float uTime;
uniform float uGroundLine;
varying vec2 outTexCoord;

void main ()
{
  float y = (1.0 - outTexCoord.y) * uSize.y;
  float x = outTexCoord.x * uSize.x;
  // Only the air right above the ground trembles. The path itself stays calm,
  // so it is always clear where your feet are.
  float air = smoothstep(uGroundLine - 330.0, uGroundLine - 130.0, y)
    * (1.0 - smoothstep(uGroundLine - 100.0, uGroundLine - 20.0, y));
  float wave = sin(y * 0.09 + uTime * 4.0 + sin(x * 0.012) * 2.0)
    + 0.6 * sin(y * 0.21 - uTime * 5.3 + x * 0.02);
  vec2 bend = vec2(wave * 1.7 * air, 0.0) / uSize;
  gl_FragColor = texture2D(uMainSampler, outTexCoord + bend);
}
`;

export class HeatFilter extends Phaser.Filters.Controller {
  /** Where the ground is on the screen, in pixels from the top. */
  groundLine = 470;

  constructor(camera: Phaser.Cameras.Scene2D.Camera) {
    registerFilter(camera, NODE_NAME, HeatNode);
    super(camera, NODE_NAME);
  }
}

class HeatNode extends Phaser.Renderer.WebGL.RenderNodes.BaseFilterShader {
  constructor(manager: Phaser.Renderer.WebGL.RenderNodes.RenderNodeManager) {
    super(NODE_NAME, manager, undefined, FRAGMENT_SOURCE);
  }

  override setupUniforms(
    controller: HeatFilter,
    context: Phaser.Renderer.WebGL.DrawingContext,
  ): void {
    const { programManager } = this;
    programManager.setUniform('uSize', [context.width, context.height]);
    programManager.setUniform('uTime', controller.camera.scene.game.loop.getDuration() % 1000);
    programManager.setUniform('uGroundLine', controller.groundLine);
  }
}
