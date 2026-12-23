import { type Session, parseSession } from "./session";
import type { Language } from "./text";

const JOURNAL = "angelic-voices:journal";
const SETTINGS = "angelic-voices:settings";

export interface Settings {
  tolerance: 2 | 5 | 7;
  sensitivity: "low" | "medium" | "high";
  octaves: boolean;
  language: Language;
  /** Judge the mood of speech. Off until asked for, as the browser may send speech to a service. */
  mood: boolean;
}

const DEFAULT_SETTINGS = { tolerance: 5, sensitivity: "medium", octaves: true } as const;

/** Finnish when the browser prefers it to English. */
const browserLanguage = (): Language =>
  navigator.languages.map((tag) => tag.slice(0, 2)).find((tag) => tag === "fi" || tag === "en") === "fi" ? "fi" : "en";

function read(key: string): unknown {
  try {
    return JSON.parse(localStorage.getItem(key) ?? "null");
  } catch {
    return null;
  }
}

/** False when the browser refuses to store (private mode, storage full). */
function write(key: string, value: unknown): boolean {
  try {
    localStorage.setItem(key, JSON.stringify(value));
    return true;
  } catch {
    return false;
  }
}

export function loadJournal(): Session[] {
  const stored = read(JOURNAL);
  if (!Array.isArray(stored)) return [];
  return stored
    .map(parseSession)
    .filter((s) => s !== null)
    .sort((a, b) => b.startedAt - a.startedAt);
}

export const saveJournal = (sessions: Session[]) => write(JOURNAL, sessions);

export function loadSettings(): Settings {
  const stored = (read(SETTINGS) ?? {}) as Partial<Settings>;
  return {
    tolerance: ([2, 5, 7] as const).find((t) => t === stored.tolerance) ?? DEFAULT_SETTINGS.tolerance,
    sensitivity: (["low", "medium", "high"] as const).find((s) => s === stored.sensitivity) ?? DEFAULT_SETTINGS.sensitivity,
    octaves: typeof stored.octaves === "boolean" ? stored.octaves : DEFAULT_SETTINGS.octaves,
    language: (["en", "fi"] as const).find((l) => l === stored.language) ?? browserLanguage(),
    mood: stored.mood === true,
  };
}

export const saveSettings = (settings: Settings) => write(SETTINGS, settings);
