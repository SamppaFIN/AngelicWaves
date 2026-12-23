import { expect, it } from "vitest";
import { MESSAGES, noteLabel } from "./text";

it("names notes and octaves", () => {
  expect(noteLabel(440, "en")).toBe("A4");
  expect(noteLabel(432, "en")).toBe("A4 −32 cents");
  expect(noteLabel(528, "en")).toBe("C5 +16 cents");
  expect(MESSAGES.en.octave(-1)).toBe("one octave below");
  expect(MESSAGES.en.octave(-2)).toBe("2 octaves below");
});

it("uses the Finnish names of B and B flat", () => {
  expect(noteLabel(493.88, "en")).toBe("B4");
  expect(noteLabel(493.88, "fi")).toBe("H4");
  expect(noteLabel(466.16, "en")).toBe("B♭4");
  expect(noteLabel(466.16, "fi")).toBe("B4");
});
