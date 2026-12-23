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
 */
export function detectPitch(samples: Float32Array, sampleRate: number, options: PitchOptions = {}): Pitch {
  const { minHz = 70, maxHz = 2200, minLevel = 0.004, maxNoise = 0.15 } = options;
  const n = samples.length;

  let mean = 0;
  for (let i = 0; i < n; i++) mean += samples[i]!;
  mean /= n;
  let power = 0;
  for (let i = 0; i < n; i++) power += (samples[i]! - mean) ** 2;
  const level = Math.sqrt(power / n);
  if (level < minLevel) return { hz: 0, level };

  const maxLag = Math.min(Math.ceil(sampleRate / minHz), n >> 1);
  const minLag = Math.max(2, Math.floor(sampleRate / maxHz));
  const window = n >> 1;

  /** How different the signal is from itself `lag` samples later. */
  const difference = (lag: number) => {
    let sum = 0;
    for (let i = 0; i < window; i++) {
      const d = samples[i]! - samples[i + lag]!;
      sum += d * d;
    }
    return sum;
  };

  // Cumulative mean normalised difference: dips towards 0 at each multiple of the period.
  const normalised = new Float32Array(maxLag + 1).fill(1);
  let running = 0;
  for (let lag = 1; lag <= maxLag; lag++) {
    const d = difference(lag);
    running += d;
    normalised[lag] = running > 0 ? (d * lag) / running : 1;
  }

  let period = 0;
  for (let lag = minLag; lag < maxLag; lag++) {
    if (normalised[lag]! < maxNoise) {
      while (lag + 1 < maxLag && normalised[lag + 1]! < normalised[lag]!) lag++;
      period = lag;
      break;
    }
  }
  if (!period) return { hz: 0, level };

  let exact = period + vertex(normalised[period - 1]!, normalised[period]!, normalised[period + 1] ?? 1);

  // One period of 963 Hz is only 50 samples, so measure across 2, 4, 8… periods for precision.
  for (let count = 2; count * exact + 3 < window; count *= 2) {
    const centre = Math.round(count * exact);
    let best = centre;
    let bestValue = Infinity;
    for (let lag = centre - 2; lag <= centre + 2; lag++) {
      const d = difference(lag);
      if (d < bestValue) [best, bestValue] = [lag, d];
    }
    if (Math.abs(best - centre) === 2) break; // The pitch is moving; keep the shorter measurement.
    exact = (best + vertex(difference(best - 1), bestValue, difference(best + 1))) / count;
  }

  return { hz: sampleRate / exact, level };
}

/** Offset (-0.5..0.5) of the lowest point of the parabola through three neighbouring values. */
function vertex(left: number, middle: number, right: number): number {
  const curve = left - 2 * middle + right;
  return curve > 0 ? Math.max(-0.5, Math.min(0.5, (left - right) / (2 * curve))) : 0;
}

export function median(values: readonly number[]): number {
  const sorted = [...values].sort((a, b) => a - b);
  return sorted[sorted.length >> 1] ?? 0;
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
