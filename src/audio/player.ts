/** Plays steady sine tones, fading each in and out so nothing clicks. */
export class TonePlayer {
  #context: AudioContext | null = null;
  #master: GainNode | null = null;
  #voices = new Map<string, { oscillator: OscillatorNode; gain: GainNode }>();
  #volume = 0.5;

  set volume(value: number) {
    this.#volume = value;
    if (this.#context) this.#master?.gain.setTargetAtTime(value ** 2, this.#context.currentTime, 0.03);
  }

  /** Makes exactly these tones sound: starts the new ones, glides changed ones, stops the rest. */
  play(tones: Record<string, number>) {
    const wanted = Object.entries(tones);
    if (!wanted.length && !this.#context) return;
    this.#context ??= new AudioContext();
    const context = this.#context;
    void context.resume();
    this.#master ??= new GainNode(context, { gain: this.#volume ** 2 });
    this.#master.connect(context.destination);
    const now = context.currentTime;

    for (const [id, voice] of this.#voices) {
      if (id in tones) continue;
      voice.gain.gain.setTargetAtTime(0, now, 0.08);
      voice.oscillator.stop(now + 0.6);
      this.#voices.delete(id);
    }
    for (const [id, hz] of wanted) {
      let voice = this.#voices.get(id);
      if (!voice) {
        voice = { oscillator: new OscillatorNode(context, { frequency: hz }), gain: new GainNode(context, { gain: 0 }) };
        voice.oscillator.connect(voice.gain).connect(this.#master);
        voice.oscillator.start();
        this.#voices.set(id, voice);
      }
      voice.oscillator.frequency.setTargetAtTime(hz, now, 0.02);
      // Shared out so that several tones together never distort.
      voice.gain.gain.setTargetAtTime(0.8 / wanted.length, now, 0.08);
    }
  }
}
