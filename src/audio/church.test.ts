import { expect, test } from "vitest";
import { MESSAGES } from "../lib/text";
import { BELL_PARTIALS, CHURCH_SOUNDS } from "./church";

test("every church sound can be told apart and played", () => {
  expect(new Set(CHURCH_SOUNDS.map(({ id }) => id)).size).toBe(CHURCH_SOUNDS.length);
  for (const { id, bell } of CHURCH_SOUNDS) {
    expect(MESSAGES.en.church[id]).toBeDefined();
    expect(MESSAGES.fi.church[id]).toBeDefined();
    if (bell) expect(bell).toHaveLength(BELL_PARTIALS.length);
  }
});
