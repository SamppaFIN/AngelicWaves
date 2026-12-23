import { expect, it } from "vitest";
import { type Session, decodeSession, encodeSession, formatDuration, parseSession } from "./session";

const session: Session = {
  startedAt: 1_760_000_000_000,
  seconds: 62.4,
  totals: [{ tone: 432, seconds: 12.3, longest: 6.1, heard: 216.2 }],
  voice: { typical: 148.2, low: 120.5, high: 190 },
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

it("still opens sessions saved or shared before voices were measured", () => {
  const { voice: _, ...old } = session;
  expect(parseSession(old)).toEqual({ ...session, voice: null });
  const link = btoa(JSON.stringify([session.startedAt, 62.4, [[432, 12.3, 6.1, 216.2]], "x"])).replace(/=+$/, "");
  expect(decodeSession(link)).toEqual({ ...session, voice: null, note: "x" });
  expect(parseSession({ ...session, voice: { typical: 100, low: 200, high: 50 } })!.voice).toBeNull();
});

it("formats durations", () => {
  expect(formatDuration(3.21, "en")).toBe("3.2 s");
  expect(formatDuration(3.21, "fi")).toBe("3,2 s");
  expect(formatDuration(59.4, "en")).toBe("59 s");
  expect(formatDuration(119.7, "en")).toBe("2 min 0 s");
});
