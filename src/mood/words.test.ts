import { readFileSync } from "node:fs";
import { expect, it } from "vitest";
import { WordPieces } from "./words";

const words = new WordPieces(JSON.parse(readFileSync("public/mood/words.json", "utf8")));

// The expected numbers come from the original tokenizer of the model.
it.each([
  ["Mulla oli tänään tosi hyvä päivä.", [2, 381, 3504, 10223, 27305, 15541, 363, 328, 31519, 37491, 37545, 1]],
  ["Ei ollut yhtään huono elokuva", [2, 23770, 31255, 383, 435, 15541, 3412, 3609, 36278, 622, 1]],
  ["Thanks for helping, you were great!", [2, 6208, 390, 9280, 37549, 475, 801, 1454, 37611, 1]],
  ["Kello on 12:45 🔔", [2, 526, 9918, 397, 37528, 37554, 37564, 37572, 37590, 37588, 37528, 243, 162, 151, 151, 1]],
])("splits %j like the original", (text, expected) => {
  expect(words.encode(text)).toEqual(expected);
});

it("does not mind extra spaces or separate accents", () => {
  expect(words.encode("  hyvä   päivä ")).toEqual(words.encode("hyvä päivä"));
  expect(words.encode("")).toEqual([2, 1]);
});
