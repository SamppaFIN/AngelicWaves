import { expect, it } from "vitest";
import { PitchTrack } from "./track";

/** Adds a note, 30 readings a second. */
function sing(track: PitchTrack, hz: number, from: number, to: number) {
  for (let i = 0; i < Math.round((to - from) * 30); i++) track.add(hz, from + i / 30);
}

it("finds the typical pitch and the usual range", () => {
  const track = new PitchTrack();
  sing(track, 100, 0, 0.5);
  sing(track, 150, 1, 4);
  sing(track, 200, 5, 6);
  const voice = track.voice()!;
  expect(voice.typical).toBeCloseTo(150, -0.5);
  expect(voice.low).toBeCloseTo(100, -0.5);
  expect(voice.high).toBeCloseTo(200, -0.5);
});

it("waits for a second of sound before judging a voice", () => {
  const track = new PitchTrack();
  expect(track.voice()).toBeNull();
  sing(track, 150, 0, 0.5);
  expect(track.voice()).toBeNull();
  sing(track, 150, 9, 9.8);
  expect(track.voice()).not.toBeNull();
});

it("ignores rare misreadings when choosing the scale", () => {
  const track = new PitchTrack();
  sing(track, 150, 0, 20);
  track.add(1900, 20);
  track.add(1900, 20.03);
  expect(track.extent()![1]).toBeLessThan(160);
});

it("breaks the curve at pauses and leaps, and thins it", () => {
  const track = new PitchTrack();
  sing(track, 150, 0, 2);
  sing(track, 160, 3, 5);
  sing(track, 400, 5, 6);
  expect(track.lines(0, 6, 600).map((line) => line[0]!.hz)).toEqual([150, 160, 400]);
  expect(track.lines(0, 6, 30).flat().length).toBeLessThanOrEqual(31);
  expect(track.lines(3.5, 4.5, 600).flat().every(({ time }) => time >= 3.5 && time <= 4.5)).toBe(true);
});
