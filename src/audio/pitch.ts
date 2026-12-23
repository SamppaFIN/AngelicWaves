export interface PitchOptions {
  minHz?: number;
  maxHz?: number;
  /** Quieter than this (RMS, 0..1) counts as silence. */
  minLevel?: number;
  /** 0 = perfectly periodic, 1 = noise. Anything above this is rejected. */
  maxNoise?: number;
}

export interface Pitch {
  /** 0 when there is no clear pitch. */
  hz: number;
  level: number;
}

/**
 * Fundamental frequency by the YIN method (de Cheveigné & Kawahara, 2002).
 *
 * Picking the loudest FFT bin gives steps of about 12 Hz with a 4096-point FFT, which cannot
 * separate 432 from 440, and it often reports an overtone of a voice instead of the
 * note. YIN looks for the period of the waveform, so it has neither problem.
 *
 * Speech glides so fast that only the newest 43 ms are searched for a period. The rest of
 * the samples then sharpen the result, as long as the pitch has been holding still.
 */
export function detectPitch(samples: Float32Array, sampleRate: number, options: PitchOptions = {}): Pitch {
  const { minHz = 70, maxHz = 2200, minLevel = 0.002, maxNoise = 0.25 } = options;
  const n = samples.length;

  const recent = Math.min(n, Math.round(sampleRate * 0.043));
  const first = n - recent;

  let mean = 0;
  for (let i = first; i < n; i++) mean += samples[i]!;
  mean /= recent;
  let power = 0;
  for (let i = first; i < n; i++) power += (samples[i]! - mean) ** 2;
  const level = Math.sqrt(power / recent);
  if (level < minLevel) return { hz: 0, level };

  const maxLag = Math.min(Math.ceil(sampleRate / minHz), recent >> 1);
  const minLag = Math.max(2, Math.floor(sampleRate / maxHz));

  /** How different the signal from `start` on is from itself `lag` samples later. */
  const difference = (lag: number, start: number, length: number) => {
    let sum = 0;
    for (let i = start; i < start + length; i++) {
      const d = samples[i]! - samples[i + lag]!;
      sum += d * d;
    }
    return sum;
  };

  // Cumulative mean normalised difference: dips towards 0 at each multiple of the period.
  const normalised = new Float32Array(maxLag + 1).fill(1);
  let running = 0;
  for (let lag = 1; lag <= maxLag; lag++) {
    const d = difference(lag, first, recent >> 1);
    running += d;
    normalised[lag] = running > 0 ? (d * lag) / running : 1;
  }

  let period = 0;
  for (let lag = minLag; lag < maxLag; lag++) {
    if (normalised[lag]! >= maxNoise) continue;
    // The lowest point of this dip, not the first bump that noise makes on its way down.
    period = lag;
    for (; lag < maxLag && normalised[lag]! < maxNoise; lag++) if (normalised[lag]! < normalised[period]!) period = lag;
    break;
  }
  if (!period) return { hz: 0, level };

  let exact = period + vertex(normalised[period - 1]!, normalised[period]!, normalised[period + 1] ?? 1);

  // One period of 963 Hz is only 50 samples, so measure across 2, 4, 8… periods for precision.
  const half = n >> 1;
  for (let count = 2; count * exact + 5 < half; count *= 2) {
    const centre = Math.round(count * exact);
    const reach = count === 2 ? 4 : 2; // The first estimate can be off by a sample or two in a noisy room.
    let best = centre;
    let bestValue = Infinity;
    for (let lag = centre - reach; lag <= centre + reach; lag++) {
      const d = difference(lag, 0, half);
      if (d < bestValue) [best, bestValue] = [lag, d];
    }
    if (Math.abs(best - centre) === reach) break; // The pitch is moving; keep the shorter measurement.
    exact = (best + vertex(difference(best - 1, 0, half), bestValue, difference(best + 1, 0, half))) / count;
  }

  return { hz: sampleRate / exact, level };
}

/** Offset (-0.5..0.5) of the lowest point of the parabola through three neighbouring values. */
function vertex(left: number, middle: number, right: number): number {
  const curve = left - 2 * middle + right;
  return curve > 0 ? Math.max(-0.5, Math.min(0.5, (left - right) / (2 * curve))) : 0;
}

/** Smooths out single misreadings without lagging behind speech. */
export class PitchFollower {
  #recent: { hz: number; time: number }[] = [];

  /** `steady` tells a pitch that another reading backs up from a stray one at the edge of a syllable. */
  add(hz: number, time: number): { hz: number; steady: boolean } {
    this.#recent = this.#recent.filter((reading) => time - reading.time < 0.1).slice(-2);
    if (!hz) return { hz: 0, steady: false };
    this.#recent.push({ hz, time });
    const agreeing = this.#recent.filter((reading) => Math.abs(Math.log2(reading.hz / hz)) < 1 / 6);
    const sorted = this.#recent.map((reading) => reading.hz).sort((a, b) => a - b);
    return { hz: sorted.length === 3 ? sorted[1]! : hz, steady: agreeing.length > 1 };
  }
}

/**
 * Folds a spectrum (in dB) onto one octave for the halo's rays.
 * Ray 0 is 432 Hz in any octave, and rays run clockwise upwards in pitch.
 */
export function foldSpectrum(decibels: Float32Array, sampleRate: number, rays: Float32Array): void {
  const hzPerBin = sampleRate / 2 / decibels.length;
  for (let i = 0; i < rays.length; i++) {
    let loudest = -Infinity;
    for (let octave = -1; octave <= 2; octave++) {
      const hz = 432 * 2 ** (octave + i / rays.length);
      if (hz > 2200) break;
      loudest = Math.max(loudest, decibels[Math.round(hz / hzPerBin)] ?? -Infinity);
    }
    rays[i] = Math.max(0, Math.min(1, (loudest + 90) / 65));
  }
}
