import { useCallback, useEffect, useRef, useState } from "react";
import type { Language } from "../lib/text";
import { MOOD_CACHES } from "./cache";
import type { FromWorker, Mood, ToWorker } from "./mood.worker";
import workerUrl from "./mood.worker?worker&url";
import { Recogniser, type RecogniserError } from "./recogniser";

export interface Phrase {
  id: number;
  text: string;
  /** Missing until the model has judged it. */
  mood?: Mood;
}

export type ModelState = { state: "off" | "ready" | "failed" } | { state: "loading"; share: number };

/** Listens to words beside the pitch and judges the mood of each phrase. The text is never stored. */
export function useMood(enabled: boolean, microphone: MediaStreamTrack | null, language: Language) {
  const [model, setModel] = useState<ModelState>({ state: "off" });
  const [phrases, setPhrases] = useState<Phrase[]>([]);
  const [partial, setPartial] = useState("");
  const [error, setError] = useState<RecogniserError | null>(null);
  const worker = useRef<Worker>(null);
  const count = useRef(0);

  const load = useCallback(() => {
    if (worker.current) return;
    const current = new Worker(workerUrl, { type: "module" });
    worker.current = current;
    current.postMessage({ start: new URL("mood/", document.baseURI).href } satisfies ToWorker);
    setModel({ state: "loading", share: 0 });
    const fail = () => {
      current.terminate();
      if (worker.current === current) worker.current = null;
      setModel({ state: "failed" });
    };
    current.onerror = fail;
    current.onmessage = ({ data }: MessageEvent<FromWorker>) => {
      if (data.type === "progress") setModel({ state: "loading", share: data.share });
      else if (data.type === "ready") setModel({ state: "ready" });
      else if (data.type === "failed") fail();
      else setPhrases((all) => all.map((phrase) => (phrase.id === data.id ? { ...phrase, mood: data.mood } : phrase)));
    };
  }, []);

  /** Stops the model and frees the space it took. */
  const remove = useCallback(() => {
    worker.current?.terminate();
    worker.current = null;
    setModel({ state: "off" });
    setPhrases([]);
    void globalThis.caches?.keys().then((names) => names.filter((name) => name.startsWith(MOOD_CACHES)).forEach((name) => caches.delete(name)));
  }, []);

  useEffect(() => () => worker.current?.terminate(), []);

  useEffect(() => {
    if (!enabled || !microphone) return;
    load();
    setPhrases([]);
    setError(null);
    const recogniser = new Recogniser({
      phrase: (text) => {
        const id = ++count.current;
        setPhrases((all) => [...all, { id, text }]);
        worker.current?.postMessage({ id, text } satisfies ToWorker);
      },
      partial: setPartial,
      error: setError,
    });
    recogniser.start(language, microphone);
    return () => {
      recogniser.stop();
      setPartial("");
    };
  }, [enabled, microphone, language, load]);

  return { model, phrases, partial, error, load, remove };
}

export type MoodState = ReturnType<typeof useMood>;
