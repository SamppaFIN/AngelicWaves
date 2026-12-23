import { describe, expect, it } from "vitest";
import { PitchFollower, detectPitch, foldSpectrum } from "./pitch";
import { TONES } from "./tones";

/** `partials` are [multiple of the fundamental, amplitude]. */
function signal(hz: number, { rate = 48000, size = 4096, noise = 0, partials = [[1, 0.3]] } = {}) {
  let seed = 1;
  const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647 - 0.5;
  return Float32Array.from({ length: size }, (_, i) =>
    partials.reduce((sum, [k, a]) => sum + a! * Math.sin((2 * Math.PI * hz * k! * i) / rate + k!), noise * random()),
  );
}

describe("detectPitch", () => {
  it.each([44100, 48000])("measures every tone and its octaves to within 0.2 Hz at %i Hz", (rate) => {
    for (const hz of TONES) {
      for (const f of [hz / 4, hz / 2, hz, hz * 2]) {
        expect(Math.abs(detectPitch(signal(f, { rate }), rate).hz - f), `${f} Hz`).toBeLessThan(0.2);
      }
    }
  });

  it("tells 432 Hz from 440 Hz", () => {
    expect(detectPitch(signal(432), 48000).hz).toBeCloseTo(432, 0);
    expect(detectPitch(signal(440), 48000).hz).toBeCloseTo(440, 0);
  });

  it("hears the note, not a louder overtone", () => {
    const voice = [[1, 0.1], [2, 0.3], [3, 0.12], [4, 0.05]];
    expect(detectPitch(signal(216, { partials: voice }), 48000).hz).toBeCloseTo(216, 0);
  });

  it("copes with a noisy room", () => {
    expect(Math.abs(detectPitch(signal(528, { noise: 0.15 }), 48000).hz - 528)).toBeLessThan(1);
  });

  it("reports nothing for silence and for plain noise", () => {
    expect(detectPitch(new Float32Array(4096), 48000).hz).toBe(0);
    expect(detectPitch(signal(0, { partials: [], noise: 0.5 }), 48000).hz).toBe(0);
  });

  it("ignores sound below the chosen level", () => {
    const quiet = signal(432, { partials: [[1, 0.004]] });
    expect(detectPitch(quiet, 48000, { minLevel: 0.01 }).hz).toBe(0);
    expect(detectPitch(quiet, 48000, { minLevel: 0.001 }).hz).toBeCloseTo(432, 0);
  });
});

it("follows a gliding voice, but not a single stray reading", () => {
  const follower = new PitchFollower();
  const read = [200, 210, 440, 220, 230, 0, 180].map((hz, i) => follower.add(hz, i / 30));
  expect(read.map(({ hz }) => hz)).toEqual([200, 210, 210, 220, 230, 0, 180]);
  expect(read.map(({ steady }) => steady)).toEqual([false, true, false, true, true, false, false]);
});

it("keeps up with a voice that glides an octave in a second", () => {
  const rate = 48000;
  let phase = 0;
  const glide = Float32Array.from({ length: rate }, (_, i) => {
    phase += (2 * Math.PI * 120 * 2 ** (i / rate)) / rate;
    return 0.1 * (Math.sin(phase) + 0.6 * Math.sin(2 * phase) + 0.4 * Math.sin(3 * phase));
  });
  for (let end = 4096; end < rate; end += 3000) {
    const heard = detectPitch(glide.subarray(end - 4096, end), rate).hz;
    const now = 120 * 2 ** ((end - 1024) / rate);
    expect(Math.abs(12 * Math.log2(heard / now)), `${now.toFixed(0)} Hz`).toBeLessThan(0.5);
  }
});

it("foldSpectrum puts every octave of 432 Hz on ray 0", () => {
  const rays = new Float32Array(120);
  const spectrum = new Float32Array(8192).fill(-120);
  spectrum[Math.round(864 / (24000 / 8192))] = -30;
  foldSpectrum(spectrum, 48000, rays);
  expect(rays.indexOf(Math.max(...rays))).toBe(0);
  expect(rays[60]).toBe(0);
});
