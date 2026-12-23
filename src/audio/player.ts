import { BELL_PARTIALS } from "./church";

/** `pure` is a single sine, `organ` has a pipe's overtones, and a list of partials is a bell struck once. */
export type Sound = "pure" | "organ" | readonly number[];

const ORGAN_OVERTONES = [0, 1, 0.55, 0.35, 0.22, 0.1, 0.12, 0.04, 0.08];
/** Seconds until a struck bell has faded away. */
const BELL_LENGTH = 9;

interface Voice {
  oscillators: OscillatorNode[];
  gain: GainNode;
}

/** Plays tones, fading each in and out so nothing clicks. */
export class TonePlayer {
  #context: AudioContext | null = null;
  #master: GainNode | null = null;
  #voices = new Map<string, Voice>();
  #volume = 0.5;
  /** Called when a sound has ended by itself, as bells do. */
  onEnd: (id: string) => void = () => {};

  set volume(value: number) {
    this.#volume = value;
    if (this.#context) this.#master?.gain.setTargetAtTime(value ** 2, this.#context.currentTime, 0.03);
  }

  /** Makes exactly these tones sound: starts the new ones, glides changed ones, stops the rest. */
  play(tones: Record<string, number>, sound: Sound = "pure") {
    const wanted = Object.entries(tones);
    if (!wanted.length && !this.#context) return;
    this.#context ??= new AudioContext();
    const context = this.#context;
    void context.resume();
    if (!this.#master) {
      this.#master = new GainNode(context, { gain: this.#volume ** 2 });
      this.#master.connect(context.destination);
    }
    const now = context.currentTime;

    for (const [id, voice] of this.#voices) {
      if (id in tones) continue;
      voice.gain.gain.setTargetAtTime(0, now, 0.08);
      for (const oscillator of voice.oscillators) oscillator.stop(now + 0.6);
      this.#voices.delete(id);
    }
    for (const [id, hz] of wanted) {
      let voice = this.#voices.get(id);
      if (!voice) {
        const gain = new GainNode(context, { gain: 0 });
        gain.connect(this.#master);
        voice = typeof sound === "string" ? steady(context, gain, hz, sound) : this.#bell(context, gain, id, hz, sound);
        this.#voices.set(id, voice);
      }
      if (voice.oscillators.length === 1) voice.oscillators[0]!.frequency.setTargetAtTime(hz, now, 0.02);
      // Shared out so that several tones together never distort.
      voice.gain.gain.setTargetAtTime(0.8 / wanted.length, now, voice.oscillators.length === 1 ? 0.08 : 0.004);
    }
  }

  #bell(context: AudioContext, gain: GainNode, id: string, hz: number, partials: readonly number[]): Voice {
    const now = context.currentTime;
    const total = BELL_PARTIALS.reduce((sum, [strength]) => sum + strength, 0);
    const oscillators = partials.map((ratio, i) => {
      const [strength, fade] = BELL_PARTIALS[i]!;
      const oscillator = new OscillatorNode(context, { frequency: hz * ratio });
      const level = new GainNode(context, { gain: strength / total });
      level.gain.setTargetAtTime(0, now, fade);
      oscillator.connect(level).connect(gain);
      oscillator.start();
      oscillator.stop(now + BELL_LENGTH);
      return oscillator;
    });
    const voice = { oscillators, gain };
    oscillators[0]!.onended = () => {
      if (this.#voices.get(id) !== voice) return; // Already stopped, or struck again.
      this.#voices.delete(id);
      this.onEnd(id);
    };
    return voice;
  }
}

function steady(context: AudioContext, gain: GainNode, hz: number, sound: "pure" | "organ"): Voice {
  const oscillator = new OscillatorNode(context, { frequency: hz });
  if (sound === "organ") {
    oscillator.setPeriodicWave(new PeriodicWave(context, { imag: ORGAN_OVERTONES, real: ORGAN_OVERTONES.map(() => 0) }));
  }
  oscillator.connect(gain);
  oscillator.start();
  return { oscillators: [oscillator], gain };
}
