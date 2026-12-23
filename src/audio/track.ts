/** Where a voice sits, in Hz. */
export interface Voice {
  /** Half of the time the voice was below this, half above. */
  typical: number;
  /** The voice stayed between these two for 80 % of the time. */
  low: number;
  high: number;
}

export interface Point {
  /** Seconds from the start. */
  time: number;
  hz: number;
}

/** Less sound than this (seconds) says nothing about a voice. */
const ENOUGH = 1;
/** Readings further apart than this (seconds) are separate syllables. */
const GAP = 0.12;
/** A jump larger than this (semitones) starts a new line instead of drawing a steep one. */
const JUMP = 5;
/** The histogram: hundredths of a semitone, counted up from here. */
const BOTTOM = 60;
const STEP = 1200;

const binOf = (hz: number) => Math.max(0, Math.round(Math.log2(hz / BOTTOM) * STEP));
const hzOf = (bin: number) => BOTTOM * 2 ** (bin / STEP);
export const semitones = (from: number, to: number) => 12 * Math.log2(to / from);

/** Remembers how the pitch moved during a session. */
export class PitchTrack {
  readonly points: Point[] = [];
  /** Time spent at each pitch, in seconds. */
  #histogram: number[] = [];
  #voiced = 0;

  add(hz: number, time: number) {
    const previous = this.points.at(-1);
    const gap = previous ? time - previous.time : Infinity;
    const length = gap < GAP ? gap : 0;
    const bin = binOf(hz);
    this.#histogram[bin] = (this.#histogram[bin] ?? 0) + length;
    this.#voiced += length;
    this.points.push({ time, hz });
  }

  /** The pitch below which the voice stayed for this share of the time. */
  #share(share: number): number {
    let left = this.#voiced * share;
    for (const [bin, seconds] of this.#histogram.entries()) {
      left -= seconds ?? 0;
      if (left <= 0 && seconds) return hzOf(bin);
    }
    return hzOf(this.#histogram.length - 1);
  }

  /** Null until there is enough sound to tell. */
  voice(): Voice | null {
    if (this.#voiced < ENOUGH) return null;
    return { typical: this.#share(0.5), low: this.#share(0.1), high: this.#share(0.9) };
  }

  /** The pitches a chart should have room for. Leaves out rare misreadings. */
  extent(): [low: number, high: number] | null {
    return this.#voiced ? [this.#share(0.01), this.#share(0.99)] : null;
  }

  /** The curve between two moments as unbroken lines, with at most `count` points in all. */
  lines(from: number, to: number, count: number): Point[][] {
    const width = (to - from) / count;
    const thinned: Point[] = [];
    let bucket: Point[] = [];
    const flush = () => {
      if (bucket.length) thinned.push(bucket.sort((a, b) => a.hz - b.hz)[bucket.length >> 1]!);
      bucket = [];
    };
    let current = -1;
    for (let i = this.#firstAfter(from); i < this.points.length; i++) {
      const point = this.points[i]!;
      if (point.time > to) break;
      // Buckets are counted from zero, not from `from`, so a scrolling curve does not shimmer.
      const index = Math.floor(point.time / width);
      if (index !== current) flush();
      current = index;
      bucket.push(point);
    }
    flush();

    const lines: Point[][] = [];
    let last: Point | undefined;
    for (const point of thinned) {
      const joined = last && point.time - last.time < Math.max(GAP, width * 2) && Math.abs(semitones(last.hz, point.hz)) < JUMP;
      if (joined) lines.at(-1)!.push(point);
      else lines.push([point]);
      last = point;
    }
    return lines;
  }

  #firstAfter(time: number): number {
    let [low, high] = [0, this.points.length];
    while (low < high) {
      const middle = (low + high) >> 1;
      if (this.points[middle]!.time < time) low = middle + 1;
      else high = middle;
    }
    return low;
  }
}
