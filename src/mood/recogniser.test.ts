import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { Recogniser } from "./recogniser";

const microphone = {} as MediaStreamTrack;

class Fake extends EventTarget {
  static latest: Fake;
  lang = "";
  starts = 0;
  onresult!: (event: unknown) => void;
  onerror!: (event: { error: string }) => void;
  onend!: () => void;
  constructor() {
    super();
    Fake.latest = this;
  }
  start(track: unknown) {
    expect(track).toBe(microphone);
    this.starts++;
  }
  abort() {}
  say(transcript: string, isFinal: boolean) {
    this.onresult({ resultIndex: 0, results: [Object.assign([{ transcript }], { isFinal })] });
  }
}

const on = { phrase: vi.fn(), partial: vi.fn(), error: vi.fn() };

beforeEach(() => {
  vi.useFakeTimers();
  vi.stubGlobal("window", globalThis);
  vi.stubGlobal("SpeechRecognition", Fake);
});
afterEach(() => {
  vi.unstubAllGlobals();
  vi.clearAllMocks();
});

it("passes on finished phrases, and keeps going through pauses", () => {
  new Recogniser(on).start("fi", microphone);
  const fake = Fake.latest;
  expect(fake.lang).toBe("fi-FI");
  fake.say("tosi hyvä", false);
  expect(on.partial).toHaveBeenLastCalledWith("tosi hyvä");
  fake.say("tosi hyvä päivä", true);
  expect(on.phrase).toHaveBeenCalledExactlyOnceWith("tosi hyvä päivä");
  fake.onerror({ error: "no-speech" });
  fake.onend();
  vi.runAllTimers();
  expect(fake.starts).toBe(2);
  expect(on.error).not.toHaveBeenCalled();
});

it("gives up on real errors, and when nothing is ever heard", () => {
  const recogniser = new Recogniser(on);
  recogniser.start("fi", microphone);
  Fake.latest.onerror({ error: "audio-capture" });
  Fake.latest.onend();
  vi.runAllTimers();
  expect(on.error).toHaveBeenCalledExactlyOnceWith("microphone");
  expect(Fake.latest.starts).toBe(1);

  recogniser.start("en", microphone);
  for (let i = 0; i < 20; i++) {
    Fake.latest.onend();
    vi.runAllTimers();
  }
  expect(on.error).toHaveBeenLastCalledWith("failed");
  expect(on.error).toHaveBeenCalledTimes(2);
});

it("stays stopped", () => {
  const recogniser = new Recogniser(on);
  recogniser.start("fi", microphone);
  Fake.latest.onend();
  recogniser.stop();
  vi.runAllTimers();
  expect(Fake.latest.starts).toBe(1);
});
