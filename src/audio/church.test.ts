import { expect, test } from "vitest";
import { BELL_PARTIALS, CHURCH_SOUNDS } from "./church";

test("every church sound can be told apart and played", () => {
  expect(new Set(CHURCH_SOUNDS.map(({ id }) => id)).size).toBe(CHURCH_SOUNDS.length);
  for (const { bell } of CHURCH_SOUNDS) {
    if (bell) expect(bell).toHaveLength(BELL_PARTIALS.length);
  }
});
