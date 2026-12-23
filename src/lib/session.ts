import type { ToneTotal } from "../audio/holds";
import { TONES } from "../audio/tones";
import type { Voice } from "../audio/track";
import type { Language } from "./text";

export interface Session {
  /** When it started, as epoch milliseconds. Doubles as the id. */
  startedAt: number;
  seconds: number;
  totals: ToneTotal[];
  /** Missing from sessions saved before the app measured it. */
  voice: Voice | null;
  note: string;
}

export const MAX_NOTE = 500;

const inRange = (value: unknown, min: number, max: number): value is number =>
  typeof value === "number" && value >= min && value <= max;

/** Storage and links can hold anything, so nothing is trusted until it has been through here. */
export function parseSession(value: unknown): Session | null {
  if (typeof value !== "object" || value === null) return null;
  const { startedAt, seconds, totals, voice, note } = value as Record<string, unknown>;
  if (!inRange(startedAt, 0, 8.64e15) || !inRange(seconds, 0, 1e6)) return null;
  if (!Array.isArray(totals) || totals.length > TONES.length || typeof note !== "string") return null;
  const valid = totals.every(
    (t) =>
      TONES.includes(t?.tone) &&
      inRange(t.seconds, 0, 1e6) &&
      inRange(t.longest, 0, 1e6) &&
      inRange(t.heard, 1, 1e5),
  );
  if (!valid) return null;
  const { typical, low, high } = (voice ?? {}) as Partial<Voice>;
  const measured = inRange(typical, 1, 1e5) && inRange(low, 1, typical) && inRange(high, typical, 1e5);
  return {
    startedAt,
    seconds,
    totals: totals.map(({ tone, seconds, longest, heard }: ToneTotal) => ({ tone, seconds, longest, heard })),
    voice: measured ? { typical, low, high } : null,
    note: note.slice(0, MAX_NOTE),
  };
}

const round = (n: number) => Math.round(n * 10) / 10;

/** Packs a session into text that can go in a link. The site has no server, so the link is the data. */
export function encodeSession(s: Session): string {
  const compact = [
    s.startedAt,
    round(s.seconds),
    s.totals.map((t) => [t.tone, round(t.seconds), round(t.longest), round(t.heard)]),
    s.note,
    s.voice && [s.voice.typical, s.voice.low, s.voice.high].map(round),
  ];
  const bytes = new TextEncoder().encode(JSON.stringify(compact));
  return btoa(String.fromCharCode(...bytes)).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

export function decodeSession(text: string): Session | null {
  try {
    const binary = atob(text.replace(/-/g, "+").replace(/_/g, "/"));
    const json = new TextDecoder().decode(Uint8Array.from(binary, (c) => c.charCodeAt(0)));
    const [startedAt, seconds, totals, note, voice] = JSON.parse(json);
    const [typical, low, high] = voice ?? [];
    return parseSession({
      startedAt,
      seconds,
      totals: totals.map(([tone, seconds, longest, heard]: number[]) => ({ tone, seconds, longest, heard })),
      voice: { typical, low, high },
      note,
    });
  } catch {
    return null;
  }
}

export const shareUrl = (s: Session) => `${location.href.split("#")[0]}#/s/${encodeSession(s)}`;

export function formatDuration(seconds: number, language: Language): string {
  if (seconds < 9.95) return `${seconds.toFixed(1).replace(".", language === "fi" ? "," : ".")} s`;
  const whole = Math.round(seconds);
  if (whole < 60) return `${whole} s`;
  return `${Math.floor(whole / 60)} min ${whole % 60} s`;
}

export const formatDate = (ms: number, language: Language) =>
  new Date(ms).toLocaleString(language === "fi" ? "fi-FI" : "en-GB", { day: "numeric", month: "long", year: "numeric", hour: "2-digit", minute: "2-digit" });
