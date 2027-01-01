import type { Planet } from '../data/types';
import { MARBLE_GLSL } from '../space/marbleGlsl';
import { MARBLE_REACH, marbleUniforms } from '../space/marble';
import { el } from './dom';

/** The size of the picture in dots. The page shows it at about half of that. */
const DOTS = 440;
const RADIUS = DOTS / 2 / MARBLE_REACH;
/** Radians per second: when nobody touches it, right after it came, and at most. */
const SPINS = { resting: 0.14, arriving: 5, most: 16 };
/** How quickly a push loses its strength. */
const FRICTION = 1.7;

/** Puts the picture of the planet on a square that fills the whole canvas. */
const SQUARE_GLSL = `
attribute vec2 aSpot;
varying vec2 outTexCoord;

void main()
{
  outTexCoord = aSpot * 0.5 + 0.5;
  gl_Position = vec4(aSpot, 0.0, 1.0);
}
`;

/**
 * A planet that you can grab and spin. It is drawn by the graphics card with the same
 * recipe as on the star map, but on a page of the logbook.
 *
 * A browser only allows a few of these drawings at the same time, and the game itself
 * needs one of them. So there is a single globe for the whole game, and it moves from
 * page to page.
 */
export class Globe {
  readonly element = el('canvas', { className: 'globe', attributes: { 'aria-hidden': 'true' } });
  private readonly gl: WebGLRenderingContext | null;
  private program: WebGLProgram | null = null;
  private planet: Planet | undefined;
  private turned = 0;
  private spin = 0;
  private last = 0;
  private frame = 0;
  private held: { x: number; at: number } | undefined;

  constructor(
    private readonly isStill: () => boolean,
    /** Somebody has given it a push. */
    private readonly onPush: (planet: Planet, strength: number) => void,
  ) {
    const { element } = this;
    element.width = DOTS;
    element.height = DOTS;
    this.gl = element.getContext('webgl', { alpha: true, antialias: false });
    if (this.gl) this.program = link(this.gl);
    // A graphics card can lose its memory, for example when a computer wakes up. Then a slice of stone has to do.
    element.addEventListener('webglcontextlost', () => (this.program = null));
    element.addEventListener('pointerdown', (event) => {
      this.held = { x: event.clientX, at: event.timeStamp };
      this.spin = 0;
      element.setPointerCapture(event.pointerId);
    });
    element.addEventListener('pointermove', (event) => {
      if (!this.held) return;
      const way = event.clientX - this.held.x;
      const angle = way / (element.getBoundingClientRect().width / 2 / MARBLE_REACH);
      const seconds = Math.max(0.004, (event.timeStamp - this.held.at) / 1000);
      this.turned += angle;
      this.spin = Math.max(-SPINS.most, Math.min(SPINS.most, this.spin * 0.6 + (angle / seconds) * 0.4));
      this.held = { x: event.clientX, at: event.timeStamp };
    });
    for (const sign of ['pointerup', 'pointercancel'] as const) {
      element.addEventListener(sign, () => {
        if (!this.held) return;
        this.held = undefined;
        // A click without a push is a little push, too.
        if (Math.abs(this.spin) < 0.6) this.spin = 3.4;
        if (this.isStill()) this.spin = 0;
        if (this.planet) this.onPush(this.planet, Math.min(1, Math.abs(this.spin) / 8));
      });
    }
  }

  /** False on the few computers that cannot draw it. */
  get works(): boolean {
    return this.program !== null;
  }

  show(planet: Planet): void {
    const { gl, program } = this;
    if (!gl || !program) return;
    this.planet = planet;
    this.held = undefined;
    this.spin = this.isStill() ? 0 : SPINS.arriving;
    const set = (name: string, value: number | readonly number[]): void => {
      const place = gl.getUniformLocation(program, name);
      if (typeof value === 'number') gl.uniform1f(place, value);
      else gl.uniform3fv(place, value);
    };
    for (const [name, value] of Object.entries(marbleUniforms(planet))) set(name, value);
    set('uPixel', 1 / RADIUS);
    set('uFine', 1);
    set('uFade', 1);
    gl.uniform2f(gl.getUniformLocation(program, 'uSun'), -0.62, -0.78);
    cancelAnimationFrame(this.frame);
    this.last = 0;
    this.frame = requestAnimationFrame(this.run);
  }

  private readonly run = (now: number): void => {
    const { gl, program, element } = this;
    if (!gl || !program) return;
    const seconds = Math.min(0.05, (now - (this.last || now)) / 1000);
    this.last = now;
    if (!this.held) {
      const resting = this.isStill() ? 0 : SPINS.resting;
      this.spin = resting + (this.spin - resting) * Math.exp(-FRICTION * seconds);
      this.turned += this.spin * seconds;
    }
    gl.uniform1f(gl.getUniformLocation(program, 'uTurn'), this.turned);
    gl.clear(gl.COLOR_BUFFER_BIT);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    // As soon as the page with it is gone, it stops working until it is needed again.
    if (element.isConnected) this.frame = requestAnimationFrame(this.run);
  };
}

function link(gl: WebGLRenderingContext): WebGLProgram | null {
  gl.getExtension('OES_standard_derivatives');
  const program = gl.createProgram();
  for (const [type, text] of [[gl.VERTEX_SHADER, SQUARE_GLSL], [gl.FRAGMENT_SHADER, MARBLE_GLSL]] as const) {
    const shader = gl.createShader(type);
    if (!shader) return null;
    // Only Phaser knows this line. An extension has to be asked for before everything else.
    gl.shaderSource(shader, text.replace('#pragma phaserTemplate(shaderName)', '').trimStart());
    gl.compileShader(shader);
    gl.attachShader(program, shader);
  }
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return null;
  gl.useProgram(program);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
  const spot = gl.getAttribLocation(program, 'aSpot');
  gl.enableVertexAttribArray(spot);
  gl.vertexAttribPointer(spot, 2, gl.FLOAT, false, 0, 0);
  gl.uniform1f(gl.getUniformLocation(program, 'uReach'), MARBLE_REACH);
  return program;
}
