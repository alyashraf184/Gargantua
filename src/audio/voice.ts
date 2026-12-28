import type { NoiseColor } from './buffers';
import { between, pick } from './noteMath';
import type { Studio } from './studio';

/** The ways out of a sound: heard directly, ringing in a big room, or as repeats. */
export interface Outlets {
  readonly dry: AudioNode;
  readonly reverb: AudioNode;
  readonly echo: AudioNode;
}

/** How a sound sits in the room. */
export interface Placement {
  /** Start time on the audio clock, in seconds. Leave out for "right now". */
  at?: number;
  /** Loudness of the whole sound. */
  gain?: number;
  /** -1 is left, 0 is the middle, 1 is right. */
  pan?: number;
  /** Every tone is this many times as high as its recipe says. */
  pitch?: number;
  /** How much is heard directly. Less of it sounds farther away. */
  dry?: number;
  /** How much of it rings out in the room (reverb). */
  wet?: number;
  /** How much of it comes back as quiet repeats. */
  echo?: number;
}

/** How loudness moves over time: rise, stay, fade away. All in seconds. */
export interface Envelope {
  attack: number;
  hold?: number;
  release: number;
}

interface PartOptions {
  gain: number;
  /** Leave out for a part that keeps sounding until stop() is called. */
  envelope?: Envelope;
  /** Seconds to wait after the start of the voice. */
  delay?: number;
  /** Send the part through this filter instead of straight to the output. */
  into?: AudioNode;
}

interface ToneOptions extends PartOptions {
  frequency: number;
  /** "sine" is pure and round. "triangle" and "sawtooth" are fuller and brighter. */
  type?: OscillatorType;
  /** Slide to this pitch over the length of the envelope. */
  glideTo?: number;
}

/**
 * A filter lets some pitches through and holds others back. "lowpass" muffles,
 * like a door between you and the music. "highpass" thins. "bandpass" keeps only
 * a narrow range, which is how plain noise turns into wind.
 */
interface FilterOptions {
  type: BiquadFilterType;
  frequency: number;
  /** How sharply it cuts. High values start to whistle. */
  q?: number;
}

interface HissOptions extends PartOptions {
  color: NoiseColor;
  /** With `glideTo` the filter slides there over the length of the envelope. */
  filter: FilterOptions & { glideTo?: number };
}

/** Two knobs of a part that can still be turned while it plays. */
interface Part {
  /** The pitch of a tone. For noise, the pitch its filter is set to. */
  readonly pitch: AudioParam;
  readonly loudness: AudioParam;
}

/** Endless parts fade in this fast. A sudden start would click. */
const SOFT_START = 0.05;
/** No setting ever moves faster than this, in seconds. */
const SHORTEST_GLIDE = 0.04;
/** Every noise runs a little slower or faster, so two layers never line up. */
const NOISE_SPEED = [0.9, 1.1] as const;

/** Change a setting smoothly. A jump in loudness is heard as a click. */
export function glide(param: AudioParam, value: number, at: number, seconds: number): void {
  // After three of these time steps the browser is 95% of the way there.
  param.setTargetAtTime(value, at, Math.max(SHORTEST_GLIDE, seconds) / 3);
}

/**
 * One sound, built from tones and noise. Every part is unplugged as soon as it
 * has gone quiet, and with the last part the whole voice disappears. That way a
 * long session never fills up the memory.
 */
export class Voice {
  /** All parts flow through here. Turn its gain to fade the whole voice. */
  readonly output: GainNode;
  private readonly start: number;
  private readonly pitch: number;
  /** What is sounding, and when it will end. */
  private readonly playing = new Map<AudioScheduledSourceNode, number>();
  private readonly swaying: OscillatorNode[] = [];
  /** Unplugged when the whole voice is over. */
  private readonly shared: AudioNode[] = [];

  constructor(
    private readonly studio: Studio,
    outlets: Outlets,
    { at = 0, gain = 1, pan = 0, pitch = 1, dry = 1, wet = 0, echo = 0 }: Placement = {},
  ) {
    const { context } = studio;
    this.start = Math.max(at, context.currentTime);
    this.pitch = pitch;
    this.output = this.share(new GainNode(context, { gain }));
    const panner = this.share(new StereoPannerNode(context, { pan }));
    this.output.connect(panner);
    const connect = (outlet: AudioNode, amount: number): void => {
      if (amount === 0) return;
      panner.connect(this.share(new GainNode(context, { gain: amount }))).connect(outlet);
    };
    connect(outlets.dry, dry);
    connect(outlets.reverb, wet);
    connect(outlets.echo, echo);
  }

  get isOver(): boolean {
    return this.playing.size === 0;
  }

  /** Add a note. */
  tone({ frequency: written, type = 'sine', glideTo, ...part }: ToneOptions): Part {
    const frequency = written * this.pitch;
    const source = new OscillatorNode(this.studio.context, { type, frequency });
    source.start(this.startOf(part));
    this.slide(source.frequency, frequency, glideTo && glideTo * this.pitch, part);
    return { pitch: source.frequency, loudness: this.plugIn(source, source, part) };
  }

  /** Add filtered noise: wind, dust, steam, fire. */
  hiss({ color, filter, ...part }: HissOptions): Part {
    const { context } = this.studio;
    const { type, frequency, q = 0.7, glideTo } = filter;
    const buffer = this.studio.noise(color);
    const playbackRate = between(...NOISE_SPEED);
    const source = new AudioBufferSourceNode(context, { buffer, loop: true, playbackRate });
    const shaper = new BiquadFilterNode(context, { type, frequency, Q: q });
    source.connect(shaper);
    // It begins anywhere in the noise, so two steps never sound the same.
    source.start(this.startOf(part), between(0, buffer.duration));
    this.slide(shaper.frequency, frequency, glideTo, part);
    return { pitch: shaper.frequency, loudness: this.plugIn(source, shaper, part) };
  }

  /** A filter that several parts can share. Pass it to them as `into`. */
  filter({ type, frequency, q = 0.7 }: FilterOptions): BiquadFilterNode {
    const filter = new BiquadFilterNode(this.studio.context, { type, frequency, Q: q });
    filter.connect(this.output);
    return this.share(filter);
  }

  /**
   * Slowly move a setting up and down, like a hand turning a knob back and
   * forth. Sound people call this an LFO, a "low frequency oscillator": a wave
   * far too slow to hear, used to move something else. It is what makes a still
   * sound feel alive.
   */
  sway(param: AudioParam, depth: number, seconds: number): void {
    const { context, swings } = this.studio;
    // Such slow changes need no update 48000 times a second. 375 times will do.
    param.automationRate = 'k-rate';
    // Each one starts at a random point of its swing, so they rarely line up.
    const periodicWave = pick(swings);
    const swing = new OscillatorNode(context, { periodicWave, frequency: 1 / seconds });
    swing.connect(this.share(new GainNode(context, { gain: depth }))).connect(param);
    swing.start(this.start);
    this.swaying.push(swing);
  }

  /** End everything at this time on the audio clock. Fade it out before. */
  stop(at: number): void {
    for (const [source, end] of this.playing) {
      if (at >= end) continue;
      source.stop(at);
      this.playing.set(source, at);
    }
  }

  private startOf(part: PartOptions): number {
    return this.start + (part.delay ?? 0);
  }

  /** Connect a source to the output and shape its loudness over time. */
  private plugIn(source: AudioScheduledSourceNode, end: AudioNode, part: PartOptions): AudioParam {
    const start = this.startOf(part);
    const volume = new GainNode(this.studio.context, { gain: 0 });
    end.connect(volume).connect(part.into ?? this.output);
    source.addEventListener('ended', () => this.unplug(source, end, volume), { once: true });

    const loudness = volume.gain;
    loudness.setValueAtTime(0, start);
    if (part.envelope) {
      const { attack, hold = 0, release } = part.envelope;
      loudness.linearRampToValueAtTime(part.gain, start + attack);
      loudness.setTargetAtTime(0, start + attack + hold, release / 5);
      // By then it is a thousandth as loud, so nobody hears it stop.
      const over = start + attack + hold + release * 1.4;
      source.stop(over);
      this.playing.set(source, over);
    } else {
      glide(loudness, part.gain, start, SOFT_START);
      this.playing.set(source, Infinity);
    }
    return loudness;
  }

  private slide(param: AudioParam, from: number, to: number | undefined, part: PartOptions): void {
    if (to === undefined || !part.envelope) return;
    const { attack, hold = 0, release } = part.envelope;
    const start = this.startOf(part);
    param.setValueAtTime(from, start);
    param.exponentialRampToValueAtTime(to, start + attack + hold + release);
  }

  private share<T extends AudioNode>(node: T): T {
    this.shared.push(node);
    return node;
  }

  private unplug(source: AudioScheduledSourceNode, ...nodes: AudioNode[]): void {
    this.playing.delete(source);
    for (const node of nodes) node.disconnect();
    source.disconnect();
    if (!this.isOver) return;
    for (const swing of this.swaying) {
      swing.stop();
      swing.disconnect();
    }
    for (const node of this.shared) node.disconnect();
  }
}
