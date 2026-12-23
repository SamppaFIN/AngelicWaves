import type { Match } from "./tones";

export interface ToneTotal {
  tone: number;
  /** Time on the tone, in seconds. */
  seconds: number;
  /** Longest unbroken hold, in seconds. */
  longest: number;
  /** Average frequency actually heard during the longest hold. */
  heard: number;
}

/** A tone counts once it has been held this long, so notes merely passed through are ignored. */
export const MIN_HOLD = 0.5;
/** A break shorter than this (a breath, a consonant) does not end the hold. */
const MAX_GAP = 0.3;

interface Hold {
  tone: number;
  start: number;
  last: number;
  hzSum: number;
  readings: number;
}

/** Adds up how long each tone has been held. Times are in seconds. */
export class HoldTracker {
  #hold: Hold | null = null;
  #totals = new Map<number, ToneTotal>();

  /** Returns the length of the hold in progress. */
  add(match: Match | null, hz: number, now: number): number {
    const hit = match?.hit ? match : null;
    if (this.#hold && (now - this.#hold.last > MAX_GAP || (hit && hit.tone !== this.#hold.tone))) this.#finish();
    if (hit) {
      this.#hold ??= { tone: hit.tone, start: now, last: now, hzSum: 0, readings: 0 };
      this.#hold.last = now;
      this.#hold.hzSum += hz;
      this.#hold.readings++;
    }
    return this.#hold ? this.#hold.last - this.#hold.start : 0;
  }

  /** Totals so far, including the hold in progress, lowest tone first. */
  totals(): ToneTotal[] {
    const merged = new Map(this.#totals);
    if (this.#hold) addHold(merged, this.#hold);
    return [...merged.values()].sort((a, b) => a.tone - b.tone);
  }

  #finish() {
    if (this.#hold) addHold(this.#totals, this.#hold);
    this.#hold = null;
  }
}

function addHold(totals: Map<number, ToneTotal>, hold: Hold) {
  const seconds = hold.last - hold.start;
  if (seconds < MIN_HOLD) return;
  const heard = hold.hzSum / hold.readings;
  const previous = totals.get(hold.tone);
  totals.set(hold.tone, {
    tone: hold.tone,
    seconds: (previous?.seconds ?? 0) + seconds,
    longest: Math.max(previous?.longest ?? 0, seconds),
    heard: previous && previous.longest >= seconds ? previous.heard : heard,
  });
}
