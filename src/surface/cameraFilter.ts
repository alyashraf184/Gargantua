import Phaser from 'phaser';

type RenderNodes = typeof Phaser.Renderer.WebGL.RenderNodes;
type FilterNode = new (
  manager: Phaser.Renderer.WebGL.RenderNodes.RenderNodeManager,
) => InstanceType<RenderNodes['BaseFilterShader']>;

/**
 * A camera filter is a small program that runs on the graphics card and changes
 * the finished picture. Phaser has to know it by name before it can be used.
 */
export function registerFilter(
  camera: Phaser.Cameras.Scene2D.Camera,
  name: string,
  node: FilterNode,
): void {
  const { renderer } = camera.scene.game;
  if (!(renderer instanceof Phaser.Renderer.WebGL.WebGLRenderer)) return;
  if (!renderer.renderNodes.hasNode(name)) renderer.renderNodes.addNodeConstructor(name, node);
}
