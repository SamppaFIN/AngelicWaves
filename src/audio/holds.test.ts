import { expect, it } from "vitest";
import { HoldTracker } from "./holds";
import { nearestTone } from "./tones";

function play(tracker: HoldTracker, hz: number, from: number, to: number) {
  for (let t = from; t <= to + 1e-9; t += 0.05) {
    tracker.add(hz ? nearestTone(hz, { tolerance: 5, octaves: true }) : null, hz, t);
  }
}

it("adds up holds and remembers the longest and what was really heard", () => {
  const tracker = new HoldTracker();
  play(tracker, 217, 0, 2);
  play(tracker, 0, 2.05, 3);
  play(tracker, 432, 3.05, 4.05);
  const [total] = tracker.totals();
  expect(total!.tone).toBe(432);
  expect(total!.seconds).toBeCloseTo(3);
  expect(total!.longest).toBeCloseTo(2);
  expect(total!.heard).toBeCloseTo(217);
});

it("bridges a short gap but not a long one", () => {
  const short = new HoldTracker();
  play(short, 528, 0, 1);
  play(short, 528, 1.2, 2);
  expect(short.totals()[0]!.longest).toBeCloseTo(2);
  const long = new HoldTracker();
  play(long, 528, 0, 1);
  play(long, 528, 1.5, 2.1);
  expect(long.totals()[0]!.longest).toBeCloseTo(1);
});

it("ignores notes passed through on a slide, and silence", () => {
  const tracker = new HoldTracker();
  for (let i = 0; i <= 60; i++) play(tracker, 400 + i * 10, i * 0.05, i * 0.05);
  play(tracker, 0, 3.05, 10);
  expect(tracker.totals()).toEqual([]);
});
