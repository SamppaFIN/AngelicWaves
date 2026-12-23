import { expect, it } from "vitest";
import { type Session, decodeSession, encodeSession, formatDuration, parseSession } from "./session";

const session: Session = {
  startedAt: 1_760_000_000_000,
  seconds: 62.4,
  totals: [{ tone: 432, seconds: 12.3, longest: 6.1, heard: 216.2 }],
  note: "Kellot soivat äänekkäästi 🔔 <b>",
};

it("survives a trip through a link", () => {
  const code = encodeSession(session);
  expect(code).toMatch(/^[\w-]+$/);
  expect(decodeSession(code)).toEqual(session);
});

it("rejects damaged or made-up data", () => {
  expect(decodeSession("not a session")).toBeNull();
  expect(decodeSession(encodeSession(session).slice(0, -9))).toBeNull();
  expect(parseSession(null)).toBeNull();
  expect(parseSession({ ...session, totals: [{ tone: 666, seconds: 1, longest: 1, heard: 1 }] })).toBeNull();
  expect(parseSession({ ...session, seconds: "62" })).toBeNull();
});

it("formats durations", () => {
  expect(formatDuration(3.21)).toBe("3.2 s");
  expect(formatDuration(59.4)).toBe("59 s");
  expect(formatDuration(119.7)).toBe("2 min 0 s");
});
