import { type Session, parseSession } from "./session";

const JOURNAL = "angelic-voices:journal";
const SETTINGS = "angelic-voices:settings";

export interface Settings {
  tolerance: 2 | 5 | 7;
  sensitivity: "low" | "medium" | "high";
  octaves: boolean;
}

export const DEFAULT_SETTINGS: Settings = { tolerance: 5, sensitivity: "medium", octaves: true };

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
  };
}

export const saveSettings = (settings: Settings) => write(SETTINGS, settings);
