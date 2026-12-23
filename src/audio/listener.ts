import { type Pitch, PitchFollower, detectPitch, foldSpectrum } from "./pitch";
import { TONES } from "./tones";

export type Source = "microphone" | "demo";
export type ListenError = "denied" | "missing" | "busy" | "unsupported" | "lost" | "failed";

export const RAY_COUNT = 120;
/** Shortest time between measurements, in seconds. About 30 a second: smooth, and easy on a phone's battery. */
const INTERVAL = 0.02;

export interface Reading extends Pitch {
  /** Time in seconds. */
  time: number;
  /** The pitch has lasted for a few measurements, so it is not a stray one at the edge of a syllable. */
  steady: boolean;
}

/** Reads sound from the microphone (or the built-in demo signal) and measures it about 30 times a second. */
export class Listener {
  /** Loudness around the halo, 0..1 per ray. Updated in place. */
  readonly rays = new Float32Array(RAY_COUNT);
  minLevel = 0.002;

  #context: AudioContext | null = null;
  #stream: MediaStream | null = null;
  #timer = 0;
  #frame = 0;

  constructor(
    private onReading: (reading: Reading) => void,
    private onLost: () => void,
  ) {}

  /** The open microphone, for others who need to hear the same sound. */
  get microphone(): MediaStreamTrack | null {
    return this.#stream?.getAudioTracks()[0] ?? null;
  }

  /** Resolves to "listening", to "cancelled" if stopped meanwhile, or to what went wrong. */
  async start(source: Source): Promise<"listening" | "cancelled" | ListenError> {
    this.stop();
    if (source === "microphone" && !navigator.mediaDevices?.getUserMedia) return "unsupported";
    // Created before the first await: Safari only allows sound to start inside the tap itself.
    const context = new AudioContext();
    this.#context = context;
    try {
      let input: AudioNode;
      if (source === "demo") {
        input = this.#demoSignal(context);
      } else {
        // Browser voice processing treats a steady hum as background noise and removes it.
        const stream = await navigator.mediaDevices.getUserMedia({
          audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false },
        });
        if (this.#context !== context) {
          stream.getTracks().forEach((track) => track.stop());
          return "cancelled"; // Stopped while the permission question was open.
        }
        this.#stream = stream;
        stream.getAudioTracks()[0]?.addEventListener("ended", () => {
          if (this.#stream !== stream) return;
          this.stop();
          this.onLost();
        });
        input = context.createMediaStreamSource(stream);
      }
      await context.resume();
      if (this.#context !== context) return "cancelled";
      this.#measure(context, input);
      return "listening";
    } catch (error) {
      if (this.#context !== context) return "cancelled";
      this.stop();
      const name = error instanceof DOMException ? error.name : "";
      if (name === "NotAllowedError" || name === "SecurityError") return "denied";
      if (name === "NotFoundError" || name === "OverconstrainedError") return "missing";
      if (name === "NotReadableError" || name === "AbortError") return "busy";
      return "failed";
    }
  }

  stop() {
    cancelAnimationFrame(this.#frame);
    clearInterval(this.#timer);
    this.#stream?.getTracks().forEach((track) => track.stop());
    this.#stream = null;
    void this.#context?.close();
    this.#context = null;
    this.rays.fill(0);
  }

  #measure(context: AudioContext, input: AudioNode) {
    // A short window follows the pitch quickly; a long one gives the rays fine detail.
    const wave = new AnalyserNode(context, { fftSize: 4096 });
    const spectrum = new AnalyserNode(context, { fftSize: 16384, smoothingTimeConstant: 0.6 });
    const silent = new GainNode(context, { gain: 0 });
    input.connect(wave).connect(silent);
    input.connect(spectrum).connect(silent).connect(context.destination);

    const samples = new Float32Array(wave.fftSize);
    const decibels = new Float32Array(spectrum.frequencyBinCount);
    const follower = new PitchFollower();
    let last = 0;

    const tick = () => {
      this.#frame = requestAnimationFrame(tick);
      const time = performance.now() / 1000;
      if (time - last < INTERVAL) return;
      last = time;
      if (context.state === "suspended") void context.resume(); // After a call or a locked screen.
      wave.getFloatTimeDomainData(samples);
      spectrum.getFloatFrequencyData(decibels);
      foldSpectrum(decibels, context.sampleRate, this.rays);
      const { hz, level } = detectPitch(samples, context.sampleRate, { minLevel: this.minLevel });
      this.onReading({ ...follower.add(hz, time), level, time });
    };
    tick();
  }

  /** A voice-like tone gliding between the five tones. It is analysed like any other sound, but not played aloud. */
  #demoSignal(context: AudioContext): AudioNode {
    const overtones = new Float32Array([0, 1, 0.5, 0.25, 0.12]);
    const voice = new OscillatorNode(context, {
      frequency: 380,
      periodicWave: new PeriodicWave(context, { real: new Float32Array(5), imag: overtones }),
    });
    const vibrato = new OscillatorNode(context, { frequency: 5 });
    vibrato.connect(new GainNode(context, { gain: 1.2 })).connect(voice.frequency);
    let step = 0;
    const next = () => voice.frequency.setTargetAtTime(TONES[step++ % TONES.length]!, context.currentTime, 0.3);
    next();
    this.#timer = window.setInterval(next, 5000);
    voice.start();
    vibrato.start();
    return voice.connect(new GainNode(context, { gain: 0.3 }));
  }
}
