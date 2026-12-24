import Phaser from 'phaser';

/**
 * A small program for the graphics card. It shows a camera's picture only
 * inside a circle, with a glowing edge. Reality View uses it for its wave.
 */

const NODE_NAME = 'FilterReveal';

const FRAGMENT_SOURCE = `
#pragma phaserTemplate(shaderName)
precision highp float;

uniform sampler2D uMainSampler;
uniform vec2 uSize;
uniform vec2 uCenter;
uniform float uRadius;
uniform float uOpacity;
uniform float uTime;
varying vec2 outTexCoord;

void main ()
{
  // Texture coordinates start at the bottom left, screen pixels at the top left.
  vec2 pixel = vec2(outTexCoord.x, 1.0 - outTexCoord.y) * uSize;
  vec2 fromCenter = pixel - uCenter;
  float angle = atan(fromCenter.y, fromCenter.x);
  float wobble = sin(angle * 9.0 + uTime * 5.0) * 5.0 + sin(angle * 23.0 - uTime * 7.0) * 2.5;
  float behindFront = uRadius + wobble - length(fromCenter);

  float inside = smoothstep(0.0, 1.5, behindFront);
  float edge = exp(-abs(behindFront) / 3.0);
  float glow = exp(-abs(behindFront) / 34.0) * 0.45;
  float echo = exp(-abs(behindFront - 46.0) / 2.0) * 0.35;
  float light = clamp(edge + glow + echo, 0.0, 1.0);
  vec3 lightColor = vec3(0.72, 0.9, 1.0) * light;

  vec4 picture = texture2D(uMainSampler, outTexCoord) * inside;
  gl_FragColor = vec4(picture.rgb + lightColor, max(picture.a, light)) * uOpacity;
}
`;

/** The settings of the filter. Change them any time. */
export class RevealFilter extends Phaser.Filters.Controller {
  /** Center and size of the circle, in screen pixels. */
  centerX = 0;
  centerY = 0;
  radius = 0;
  opacity = 1;

  constructor(camera: Phaser.Cameras.Scene2D.Camera) {
    registerNode(camera);
    super(camera, NODE_NAME);
  }
}

class RevealNode extends Phaser.Renderer.WebGL.RenderNodes.BaseFilterShader {
  constructor(manager: Phaser.Renderer.WebGL.RenderNodes.RenderNodeManager) {
    super(NODE_NAME, manager, undefined, FRAGMENT_SOURCE);
  }

  override setupUniforms(
    controller: RevealFilter,
    context: Phaser.Renderer.WebGL.DrawingContext,
  ): void {
    const { programManager } = this;
    programManager.setUniform('uSize', [context.width, context.height]);
    programManager.setUniform('uCenter', [controller.centerX, controller.centerY]);
    programManager.setUniform('uRadius', controller.radius);
    programManager.setUniform('uOpacity', controller.opacity);
    programManager.setUniform('uTime', controller.camera.scene.game.loop.getDuration() % 1000);
  }
}

/** Phaser has to know the program by name before a filter can use it. */
function registerNode(camera: Phaser.Cameras.Scene2D.Camera): void {
  const { renderer } = camera.scene.game;
  if (!(renderer instanceof Phaser.Renderer.WebGL.WebGLRenderer)) return;
  if (!renderer.renderNodes.hasNode(NODE_NAME)) {
    renderer.renderNodes.addNodeConstructor(NODE_NAME, RevealNode);
  }
}
