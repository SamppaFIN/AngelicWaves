import { expect, it } from "vitest";
import { haloTurn, nearestTone, noteLabel, octaveLabel } from "./tones";

const exact = { tolerance: 5, octaves: false };
const anyOctave = { tolerance: 5, octaves: true };

it("counts a tone only inside the tolerance", () => {
  expect(nearestTone(436.9, exact)).toMatchObject({ tone: 432, hit: true });
  expect(nearestTone(440, exact)).toMatchObject({ tone: 432, hit: false });
  expect(nearestTone(440, { tolerance: 7, octaves: true }).hit).toBe(false);
});

it("accepts other octaves only when asked", () => {
  expect(nearestTone(216, anyOctave)).toMatchObject({ tone: 432, octave: -1, target: 216, hit: true });
  expect(nearestTone(216, exact).hit).toBe(false);
  expect(nearestTone(481.5, anyOctave)).toMatchObject({ tone: 963, octave: -1, hit: true });
});

it("scales the tolerance with the octave", () => {
  expect(nearestTone(219, anyOctave).hit).toBe(false); // 3 Hz here is 6 Hz at 432
  expect(nearestTone(218, anyOctave).hit).toBe(true);
});

it("places octaves on the same point of the halo", () => {
  expect(haloTurn(432)).toBe(0);
  expect(haloTurn(264)).toBeCloseTo(haloTurn(528));
});

it("names notes and octaves", () => {
  expect(noteLabel(440)).toBe("A4");
  expect(noteLabel(432)).toBe("A4 −32 cents");
  expect(noteLabel(528)).toBe("C5 +16 cents");
  expect(octaveLabel(-1)).toBe("one octave below");
  expect(octaveLabel(-2)).toBe("2 octaves below");
});
