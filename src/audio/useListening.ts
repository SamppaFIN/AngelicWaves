import { useCallback, useEffect, useRef, useState } from "react";
import type { Session } from "../lib/session";
import type { Settings } from "../lib/storage";
import { HoldTracker, type ToneTotal } from "./holds";
import { type ListenError, Listener, type Source } from "./listener";
import { type Match, nearestTone } from "./tones";

const MIN_LEVEL = { low: 0.015, medium: 0.004, high: 0.001 };
/** The text changes at most this often (seconds); the halo itself moves every frame. */
const TEXT_INTERVAL = 0.1;
/** Seconds without a note before offering help. */
const QUIET_AFTER = 7;

export interface Heard {
  hz: number;
  match: Match;
}

export interface Live {
  hz: number;
  match: Match | null;
  /** The latest steady pitch. Stays after the sound ends, as speech is mostly gaps. */
  last: Heard | null;
  /** Length of the current hold in seconds. */
  held: number;
}

export interface Snapshot extends Live {
  totals: ToneTotal[];
  seconds: number;
  /** No clear note for a while: `silent` when almost no sound arrives at all. */
  trouble: "silent" | "unclear" | null;
}

const NOTHING: Snapshot = { hz: 0, match: null, last: null, held: 0, totals: [], seconds: 0, trouble: null };

export type Status = "idle" | "starting" | "listening";

export function useListening(settings: Settings) {
  const [status, setStatus] = useState<Status>("idle");
  const [source, setSource] = useState<Source>("microphone");
  const [error, setError] = useState<ListenError | null>(null);
  const [snapshot, setSnapshot] = useState<Snapshot>(NOTHING);
  /** The finished session waiting to be saved or discarded. */
  const [finished, setFinished] = useState<Session | null>(null);

  const live = useRef<Live>(NOTHING);
  const options = useRef(settings);
  const run = useRef({ tracker: new HoldTracker(), startedAt: 0, start: 0, lastNote: 0, lastText: 0, peak: 0, source });
  const listener = useRef<Listener>(null);

  const finish = useCallback(() => {
    listener.current?.stop();
    const { tracker, startedAt, start, source } = run.current;
    const totals = tracker.totals();
    if (source === "microphone" && start && totals.length) {
      setFinished({ startedAt, seconds: performance.now() / 1000 - start, totals, note: "" });
    }
    run.current.start = 0;
    const stopped = { ...NOTHING, last: source === "microphone" ? live.current.last : null };
    live.current = stopped;
    setSnapshot(stopped);
    setStatus("idle");
  }, []);

  listener.current ??= new Listener(
    ({ hz, level, time, steady }) => {
      const now = run.current;
      if (!now.start) return;
      const match = hz ? nearestTone(hz, options.current) : null;
      const held = now.tracker.add(match, hz, time);
      const last = match && steady ? { hz, match } : live.current.last;
      live.current = { hz, match, last, held };
      now.peak = Math.max(now.peak, level);
      if (hz) [now.lastNote, now.peak] = [time, 0];
      if (time - now.lastText < TEXT_INTERVAL) return;
      now.lastText = time;
      const quiet = time - now.lastNote > QUIET_AFTER;
      setSnapshot({
        ...live.current,
        totals: now.tracker.totals(),
        seconds: time - now.start,
        trouble: !quiet ? null : now.peak < MIN_LEVEL[options.current.sensitivity] ? "silent" : "unclear",
      });
    },
    () => {
      finish();
      setError("lost");
    },
  );

  useEffect(() => {
    options.current = settings;
    listener.current!.minLevel = MIN_LEVEL[settings.sensitivity];
  }, [settings]);

  const start = useCallback(async (from: Source) => {
    setError(null);
    setFinished(null);
    live.current = NOTHING;
    setSnapshot(NOTHING);
    setSource(from);
    setStatus("starting");
    const result = await listener.current!.start(from);
    if (result === "cancelled") return;
    if (result !== "listening") {
      setError(result);
      setStatus("idle");
      return;
    }
    const now = performance.now() / 1000;
    run.current = { tracker: new HoldTracker(), startedAt: Date.now(), start: now, lastNote: now, lastText: 0, peak: 0, source: from };
    setStatus("listening");
  }, []);

  useEffect(() => () => listener.current?.stop(), []);

  // Keep the phone's screen on while listening.
  useEffect(() => {
    if (status !== "listening" || !navigator.wakeLock) return;
    let lock: WakeLockSentinel | undefined;
    let done = false;
    const request = async () => {
      if (document.visibilityState !== "visible") return;
      try {
        lock = await navigator.wakeLock.request("screen");
        if (done) void lock.release();
      } catch {
        // Refused, for example in battery saver. Listening works without it.
      }
    };
    void request();
    document.addEventListener("visibilitychange", request);
    return () => {
      done = true;
      document.removeEventListener("visibilitychange", request);
      void lock?.release();
    };
  }, [status]);

  return {
    status,
    source,
    error,
    snapshot,
    finished,
    live,
    rays: listener.current.rays,
    start,
    stop: finish,
    clearFinished: useCallback(() => setFinished(null), []),
  };
}

export type Listening = ReturnType<typeof useListening>;
