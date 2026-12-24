import { volumeToGain } from './noteMath';
import { glide, type Outlets } from './voice';

/** Quiet repeats, each one softer and darker than the one before. */
const ECHO = { seconds: 0.43, repeat: 0.36, darkAbove: 1900, level: 0.55 };
/** The last step. It holds back the loudest peaks, so nothing ever crackles. */
const LIMITER = { threshold: -8, knee: 6, ratio: 12, attack: 0.003, release: 0.25 };
/** The browser's limiter also turns everything up a bit. This undoes it. */
const AFTER_LIMITER = 0.67;

/** In Reality View music and nature lose their low, warm part and move away. */
const REALITY_VIEW = { cutBelow: 700, loudness: 0.45, fadeSeconds: 0.9 };
/** Far below what we can hear, so normally this filter changes nothing. */
const CUT_NOTHING = 10;

const VOLUME_FADE_SECONDS = 0.15;

/** One of the ways the world takes through the mixer. */
interface Lane {
  distance: GainNode;
  thin: BiquadFilterNode;
}

/**
 * The mixing desk. Every sound of the game ends up here.
 *
 *   music and nature -> distance -> thin --+
 *   effects and loops ---------------------+--> volume -> limiter -> speakers
 *   a little of both                       |
 *     -> hall and echo --------------------+
 */
export class Mixer {
  /** For effects and loops. */
  readonly effects: Outlets;
  /** For everything that belongs to the world: its music and its nature. */
  readonly world: Outlets;
  private readonly volume: GainNode;
  private readonly lanes: readonly Lane[];
  /** The huge room that all sounds share. Silent until its echo pattern is ready. */
  private readonly hall: ConvolverNode;

  constructor(private readonly context: BaseAudioContext) {
    // It starts silent. The first setVolume fades it in.
    this.volume = new GainNode(context, { gain: 0 });
    this.volume
      .connect(new DynamicsCompressorNode(context, LIMITER))
      .connect(new GainNode(context, { gain: AFTER_LIMITER }))
      .connect(context.destination);

    this.hall = new ConvolverNode(context);
    this.hall.connect(this.volume);
    this.effects = { dry: this.volume, reverb: this.hall, echo: this.makeEcho() };

    const dry = this.makeLane(this.effects.dry);
    const wet = this.makeLane(this.effects.reverb);
    const echo = this.makeLane(this.effects.echo);
    this.lanes = [dry, wet, echo];
    this.world = { dry: dry.distance, reverb: wet.distance, echo: echo.distance };
  }

  openHall(echoPattern: AudioBuffer): void {
    this.hall.buffer = echoPattern;
  }

  setVolume(volume: number): void {
    glide(this.volume.gain, volumeToGain(volume), this.context.currentTime, VOLUME_FADE_SECONDS);
  }

  setRealityView(on: boolean): void {
    const now = this.context.currentTime;
    const { cutBelow, loudness, fadeSeconds } = REALITY_VIEW;
    for (const { distance, thin } of this.lanes) {
      glide(distance.gain, on ? loudness : 1, now, fadeSeconds);
      glide(thin.frequency, on ? cutBelow : CUT_NOTHING, now, fadeSeconds);
    }
  }

  private makeLane(target: AudioNode): Lane {
    const distance = new GainNode(this.context);
    const thin = new BiquadFilterNode(this.context, { type: 'highpass', frequency: CUT_NOTHING });
    distance.connect(thin).connect(target);
    return { distance, thin };
  }

  private makeEcho(): AudioNode {
    const wait = new DelayNode(this.context, { delayTime: ECHO.seconds, maxDelayTime: 1 });
    const darker = new BiquadFilterNode(this.context, {
      type: 'lowpass',
      frequency: ECHO.darkAbove,
    });
    const level = new GainNode(this.context, { gain: ECHO.level });
    wait.connect(darker).connect(new GainNode(this.context, { gain: ECHO.repeat })).connect(wait);
    darker.connect(level).connect(this.volume);
    level.connect(this.hall);
    return wait;
  }
}
