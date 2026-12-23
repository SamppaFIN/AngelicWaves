import type { ToneTotal } from "../audio/holds";
import { TONES } from "../audio/tones";

export interface Session {
  /** When it started, as epoch milliseconds. Doubles as the id. */
  startedAt: number;
  seconds: number;
  totals: ToneTotal[];
  note: string;
}

export const MAX_NOTE = 500;

const inRange = (value: unknown, min: number, max: number): value is number =>
  typeof value === "number" && value >= min && value <= max;

/** Storage and links can hold anything, so nothing is trusted until it has been through here. */
export function parseSession(value: unknown): Session | null {
  if (typeof value !== "object" || value === null) return null;
  const { startedAt, seconds, totals, note } = value as Record<string, unknown>;
  if (!inRange(startedAt, 0, 8.64e15) || !inRange(seconds, 0, 1e6)) return null;
  if (!Array.isArray(totals) || totals.length > TONES.length || typeof note !== "string") return null;
  const valid = totals.every(
    (t) =>
      TONES.some((tone) => tone.hz === t?.tone) &&
      inRange(t.seconds, 0, 1e6) &&
      inRange(t.longest, 0, 1e6) &&
      inRange(t.heard, 1, 1e5),
  );
  if (!valid) return null;
  return {
    startedAt,
    seconds,
    totals: totals.map(({ tone, seconds, longest, heard }: ToneTotal) => ({ tone, seconds, longest, heard })),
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
  ];
  const bytes = new TextEncoder().encode(JSON.stringify(compact));
  return btoa(String.fromCharCode(...bytes)).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

export function decodeSession(text: string): Session | null {
  try {
    const binary = atob(text.replace(/-/g, "+").replace(/_/g, "/"));
    const json = new TextDecoder().decode(Uint8Array.from(binary, (c) => c.charCodeAt(0)));
    const [startedAt, seconds, totals, note] = JSON.parse(json);
    return parseSession({
      startedAt,
      seconds,
      totals: totals.map(([tone, seconds, longest, heard]: number[]) => ({ tone, seconds, longest, heard })),
      note,
    });
  } catch {
    return null;
  }
}

export const shareUrl = (s: Session) => `${location.href.split("#")[0]}#/s/${encodeSession(s)}`;

export function formatDuration(seconds: number): string {
  if (seconds < 9.95) return `${seconds.toFixed(1)} s`;
  const whole = Math.round(seconds);
  if (whole < 60) return `${whole} s`;
  return `${Math.floor(whole / 60)} min ${whole % 60} s`;
}

export const formatDate = (ms: number) =>
  new Date(ms).toLocaleString("en-GB", { day: "numeric", month: "long", year: "numeric", hour: "2-digit", minute: "2-digit" });
