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
/** Water swallows the bright part of every sound. */
const UNDER_WATER = { cutAbove: 1500, fadeSeconds: 0.25 };
/** While the game is paused, the world plays on behind a closed door. */
const PAUSED = { cutAbove: 900, loudness: 0.55, fadeSeconds: 0.35 };
/**
 * All of our instruments are soft, and many soft things together sound a bit like wool. So the
 * music gets a little more light above 3,600, and a little less weight around 230. In decibels.
 */
const MUSIC_TONE = { light: { above: 3600, boost: 3.5 }, weight: { around: 230, boost: -1.5, width: 0.8 } };
/** While somebody talks, the music makes room for the voice. Slow enough that nobody notices it. */
const HUSHED = { loudness: 0.58, inSeconds: 0.8, outSeconds: 2.2 };
/** Outside of what we can hear, so normally the filters change nothing. */
const CUT_NOTHING = { below: 10, above: 20_000 };

const VOLUME_FADE_SECONDS = 0.15;

/** One of the ways the world takes through the mixer. */
interface Lane {
  distance: GainNode;
  thin: BiquadFilterNode;
  muffle: BiquadFilterNode;
  target: AudioNode;
}

/**
 * The mixing desk. Every sound of the game ends up here.
 *
 *   music (fader) and nature (fader), each -> distance -> thin -> muffle --+
 *   effects and loops (fader) ---------------------------------------------+--> volume -> limiter -> speakers
 *   a little of both                                                       |
 *     -> hall and echo ----------------------------------------------------+
 */
export class Mixer {
  /** For effects and loops. */
  readonly effects: Outlets;
  /** For the sound of the place itself: wind, ice and lava. */
  readonly nature: Outlets;
  readonly music: Outlets;
  private readonly musicFader: readonly GainNode[];
  /** For everything that is not music. */
  private readonly soundFader: readonly GainNode[];
  private isInReality = false;
  /** The music has its own version for Reality View, so it stays as it is. */
  private isMusicReady = false;
  private isHushed = false;
  private isUnderWater = false;
  private isPaused = false;
  private readonly volume: GainNode;
  private readonly lanes: { nature: readonly Lane[]; music: readonly Lane[] };
  /** Half of the sample rate is the highest sound that an audio clock knows. */
  private readonly highest: number;
  /** The huge room that all sounds share. Silent until its echo pattern is ready. */
  private readonly hall: ConvolverNode;

  constructor(private readonly context: BaseAudioContext) {
    this.highest = Math.min(CUT_NOTHING.above, context.sampleRate / 2);
    // It starts silent. The first setVolume fades it in.
    this.volume = new GainNode(context, { gain: 0 });
    this.volume
      .connect(new DynamicsCompressorNode(context, LIMITER))
      .connect(new GainNode(context, { gain: AFTER_LIMITER }))
      .connect(context.destination);

    this.hall = new ConvolverNode(context);
    this.hall.connect(this.volume);
    const speakers: Outlets = { dry: this.volume, reverb: this.hall, echo: this.makeEcho() };

    const lanes = (): { all: Lane[]; outlets: Outlets } => {
      const [dry, wet, echo] = [speakers.dry, speakers.reverb, speakers.echo].map((target) => this.makeLane(target));
      return { all: [dry, wet, echo], outlets: { dry: dry.distance, reverb: wet.distance, echo: echo.distance } };
    };
    const [forNature, forMusic] = [lanes(), lanes()];
    for (const lane of forMusic.all) this.brighten(lane);
    this.lanes = { nature: forNature.all, music: forMusic.all };

    const effects = this.makeFader(speakers);
    const nature = this.makeFader(forNature.outlets);
    const music = this.makeFader(forMusic.outlets);
    [this.effects, this.nature, this.music] = [effects.outlets, nature.outlets, music.outlets];
    this.soundFader = [...effects.gains, ...nature.gains];
    this.musicFader = music.gains;
  }

  openHall(echoPattern: AudioBuffer): void {
    this.hall.buffer = echoPattern;
  }

  setVolume(volume: number): void {
    glide(this.volume.gain, volumeToGain(volume), this.context.currentTime, VOLUME_FADE_SECONDS);
  }

  /** How loud the music and everything else are, from 0 to 1 each. */
  setBalance(music: number, sounds: number): void {
    const now = this.context.currentTime;
    for (const { gain } of this.musicFader) glide(gain, volumeToGain(music), now, VOLUME_FADE_SECONDS);
    for (const { gain } of this.soundFader) glide(gain, volumeToGain(sounds), now, VOLUME_FADE_SECONDS);
  }

  /** @param isMusicReady true if the music changes by itself, so that only nature has to step back */
  setRealityView(on: boolean, isMusicReady = false): void {
    this.isInReality = on;
    this.isMusicReady = isMusicReady;
    const { cutBelow, fadeSeconds } = REALITY_VIEW;
    const { nature, music } = this.lanes;
    const thinOut = (lanes: readonly Lane[], isThin: boolean): void => {
      for (const { thin } of lanes) {
        glide(thin.frequency, isThin ? cutBelow : CUT_NOTHING.below, this.context.currentTime, fadeSeconds);
      }
    };
    thinOut(nature, on);
    thinOut(music, on && !isMusicReady);
    this.setDistance(fadeSeconds);
  }

  setHush(on: boolean): void {
    this.isHushed = on;
    this.setDistance(on ? HUSHED.inSeconds : HUSHED.outSeconds);
  }

  setUnderWater(on: boolean): void {
    this.isUnderWater = on;
    this.setMuffle(UNDER_WATER.fadeSeconds);
  }

  setPaused(on: boolean): void {
    this.isPaused = on;
    this.setMuffle(PAUSED.fadeSeconds);
    this.setDistance(PAUSED.fadeSeconds);
  }

  /** Several things can make the world quieter at the same time. */
  private setDistance(fadeSeconds: number): void {
    const { nature, music } = this.lanes;
    const setLevel = (lanes: readonly Lane[], isFar: boolean, closeness = 1): void => {
      const level = closeness * (isFar ? REALITY_VIEW.loudness : 1) * (this.isPaused ? PAUSED.loudness : 1);
      for (const { distance } of lanes) glide(distance.gain, level, this.context.currentTime, fadeSeconds);
    };
    setLevel(nature, this.isInReality);
    setLevel(music, this.isInReality && !this.isMusicReady, this.isHushed ? HUSHED.loudness : 1);
  }

  /** The same for the bright part of every sound. */
  private setMuffle(fadeSeconds: number): void {
    const cutAbove = Math.min(
      this.highest,
      this.isUnderWater ? UNDER_WATER.cutAbove : Infinity,
      this.isPaused ? PAUSED.cutAbove : Infinity,
    );
    for (const { muffle } of [...this.lanes.nature, ...this.lanes.music]) {
      glide(muffle.frequency, cutAbove, this.context.currentTime, fadeSeconds);
    }
  }

  /** Three knobs that are always turned together, in front of three outlets. */
  private makeFader({ dry, reverb, echo }: Outlets): { outlets: Outlets; gains: readonly GainNode[] } {
    const knob = (outlet: AudioNode): GainNode => {
      const gain = new GainNode(this.context);
      gain.connect(outlet);
      return gain;
    };
    const outlets = { dry: knob(dry), reverb: knob(reverb), echo: knob(echo) };
    return { outlets, gains: Object.values(outlets) };
  }

  private makeLane(target: AudioNode): Lane {
    const { context } = this;
    const distance = new GainNode(context);
    const thin = new BiquadFilterNode(context, { type: 'highpass', frequency: CUT_NOTHING.below });
    const muffle = new BiquadFilterNode(context, { type: 'lowpass', frequency: this.highest });
    distance.connect(thin).connect(muffle).connect(target);
    return { distance, thin, muffle, target };
  }

  /** See MUSIC_TONE. It sits at the end of a lane, after everything that can change. */
  private brighten({ muffle, target }: Lane): void {
    const { light, weight } = MUSIC_TONE;
    const less = new BiquadFilterNode(this.context, { type: 'peaking', frequency: weight.around, Q: weight.width, gain: weight.boost });
    const more = new BiquadFilterNode(this.context, { type: 'highshelf', frequency: light.above, gain: light.boost });
    muffle.disconnect();
    muffle.connect(less).connect(more).connect(target);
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
