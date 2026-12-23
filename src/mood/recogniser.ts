import type { Language } from "../lib/text";

export type RecogniserError = "blocked" | "microphone" | "language" | "network" | "failed";

/** The part of the Web Speech API used here. TypeScript does not know it in every version. */
interface Recognition extends EventTarget {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  start(track?: MediaStreamTrack): void;
  abort(): void;
  onresult: ((event: { resultIndex: number; results: ArrayLike<ArrayLike<{ transcript: string }> & { isFinal: boolean }> }) => void) | null;
  onerror: ((event: { error: string }) => void) | null;
  onend: (() => void) | null;
}

const Recognition = () => {
  const scope = globalThis as { SpeechRecognition?: new () => Recognition; webkitSpeechRecognition?: new () => Recognition };
  return scope.SpeechRecognition ?? scope.webkitSpeechRecognition;
};

export const canRecognise = () => Boolean(Recognition());

const TAGS = { en: "en-US", fi: "fi-FI" };
const ERRORS: Record<string, RecogniserError | null> = {
  "not-allowed": "blocked",
  "service-not-allowed": "blocked",
  "audio-capture": "microphone",
  "language-not-supported": "language",
  network: "network",
  "no-speech": null,
  aborted: null,
};
/** Browsers end recognition after every pause. Ending this many times without a word means it does not work. */
const MAX_EMPTY = 12;

/** Turns speech into text with the browser's own recogniser, and keeps it going through pauses. */
export class Recogniser {
  #current: Recognition | null = null;
  #timer = 0;

  constructor(
    private on: {
      /** A finished phrase. */
      phrase: (text: string) => void;
      /** The words of a phrase that is still going on. */
      partial: (text: string) => void;
      /** Recognition has stopped for good. */
      error: (error: RecogniserError) => void;
    },
  ) {}

  /** Shares the microphone that is already open, as some browsers refuse to open it twice. Others ignore the track. */
  start(language: Language, microphone: MediaStreamTrack) {
    this.stop();
    const Class = Recognition();
    if (!Class) return;
    const recognition = new Class();
    this.#current = recognition;
    recognition.lang = TAGS[language];
    recognition.continuous = true;
    recognition.interimResults = true;

    let empty = 0;
    recognition.onresult = ({ resultIndex, results }) => {
      empty = 0;
      let partial = "";
      for (let i = resultIndex; i < results.length; i++) {
        const text = results[i]![0]!.transcript.trim();
        if (!results[i]!.isFinal) partial += ` ${text}`;
        else if (text) this.on.phrase(text);
      }
      this.on.partial(partial.trim());
    };
    recognition.onerror = ({ error }) => {
      const reason = error in ERRORS ? ERRORS[error] : "failed";
      if (reason) this.#fail(reason);
    };
    recognition.onend = () => {
      if (this.#current !== recognition) return;
      if (++empty > MAX_EMPTY) return this.#fail("failed");
      this.#timer = window.setTimeout(() => this.#run(recognition, microphone), 250);
    };
    this.#run(recognition, microphone);
  }

  stop() {
    clearTimeout(this.#timer);
    const recognition = this.#current;
    this.#current = null;
    recognition?.abort();
  }

  #run(recognition: Recognition, microphone: MediaStreamTrack) {
    try {
      recognition.start(microphone);
    } catch {
      this.#fail("failed");
    }
  }

  #fail(error: RecogniserError) {
    if (!this.#current) return;
    this.stop();
    this.on.error(error);
  }
}
