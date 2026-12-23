import { useCallback, useEffect, useRef, useState } from "react";
import type { Session } from "../lib/session";
import type { Settings } from "../lib/storage";
import { HoldTracker, type ToneTotal } from "./holds";
import { type ListenError, Listener, type Source } from "./listener";
import { type Match, nearestTone } from "./tones";
import { PitchTrack, type Voice, semitones } from "./track";

const MIN_LEVEL = { low: 0.01, medium: 0.002, high: 0.0007 };
/** The text changes at most this often (seconds); the halo itself moves every frame. */
const TEXT_INTERVAL = 0.1;
/** Seconds without a note before offering help. */
const QUIET_AFTER = 7;
/** Speech glides all the time. A note held this long (seconds) is sung or played on purpose. */
const SUNG_AFTER = 0.7;
/** Seconds the advice about a sung note stays after it ends. */
const SUNG_LINGER = 0.8;
/** The figures about a voice change at most this often (seconds), so they can be read. */
const VOICE_INTERVAL = 1;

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
  /** The sound is a note held on purpose, not speech. */
  sung: boolean;
}

export interface Snapshot extends Live {
  totals: ToneTotal[];
  seconds: number;
  voice: Voice | null;
  /** No clear note for a while: `silent` when almost no sound arrives at all. */
  trouble: "silent" | "unclear" | null;
}

const NOTHING: Snapshot = { hz: 0, match: null, last: null, held: 0, sung: false, totals: [], seconds: 0, voice: null, trouble: null };

const newRun = (source: Source, start = 0) => ({
  source,
  tracker: new HoldTracker(),
  track: new PitchTrack(),
  startedAt: Date.now(),
  start,
  lastNote: start,
  lastText: 0,
  voice: null as Voice | null,
  lastVoice: 0,
  peak: 0,
  /** The note being held: its pitch, and when it began and was last heard. */
  note: { hz: 0, since: 0, last: 0 },
  lastSung: -Infinity,
});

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
  const run = useRef(newRun(source));
  const listener = useRef<Listener>(null);

  const finish = useCallback(() => {
    listener.current?.stop();
    const { tracker, track, startedAt, start, source } = run.current;
    const totals = tracker.totals();
    const voice = track.voice();
    if (source === "microphone" && start && (totals.length || voice)) {
      setFinished({ startedAt, seconds: performance.now() / 1000 - start, totals, voice, note: "" });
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
      if (hz && steady) now.track.add(hz, time - now.start);
      if (hz) {
        const { note } = now;
        if (time - note.last > 0.2 || Math.abs(semitones(note.hz, hz)) > 0.6) now.note = { hz, since: time, last: time };
        else now.note = { hz: note.hz + (hz - note.hz) * 0.05, since: note.since, last: time };
        if (time - now.note.since >= SUNG_AFTER) now.lastSung = time;
      }
      live.current = { hz, match, last, held, sung: time - now.lastSung < SUNG_LINGER };
      now.peak = Math.max(now.peak, level);
      if (hz) [now.lastNote, now.peak] = [time, 0];
      if (time - now.lastText < TEXT_INTERVAL) return;
      now.lastText = time;
      if (time - now.lastVoice >= VOICE_INTERVAL) [now.voice, now.lastVoice] = [now.track.voice(), time];
      const quiet = time - now.lastNote > QUIET_AFTER;
      setSnapshot({
        ...live.current,
        totals: now.tracker.totals(),
        seconds: time - now.start,
        voice: now.voice,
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
    run.current = newRun(from, performance.now() / 1000);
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
    /** The open microphone, null when it is off or the demo is on. */
    microphone: listener.current.microphone,
    /** The pitch history of the latest session. */
    track: run.current.track,
    start,
    stop: finish,
    clearFinished: useCallback(() => setFinished(null), []),
  };
}

export type Listening = ReturnType<typeof useListening>;
