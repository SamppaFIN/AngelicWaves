/** Strengths and fade times (seconds) of a bell's partials, from the hum note up. */
export const BELL_PARTIALS = [
  [0.5, 4],
  [0.8, 2.4],
  [0.7, 2],
  [0.25, 1.2],
  [1, 1.5],
  [0.7, 0.9],
  [0.5, 0.6],
] as const;

export interface ChurchSound {
  id: string;
  /** The A of an organ, or the strike note of a bell. */
  hz: number;
  /** Shown when the figure is an estimate rather than an exact pitch. */
  about?: boolean;
  name: string;
  detail: string;
  /** Bells only: each partial's frequency divided by the strike note. */
  bell?: readonly number[];
}

/** Pitches used in churches. The sources are listed on the Background page. */
export const CHURCH_SOUNDS: readonly ChurchSound[] = [
  { id: "organ-440", hz: 440, name: "Organ today", detail: "The modern A" },
  { id: "organ-415", hz: 415, name: "Baroque pitch", detail: "Bach's church music as played now" },
  { id: "organ-465", hz: 465, about: true, name: "Bach's organs", detail: "The old, higher choir pitch" },
  { id: "organ-390", hz: 390, name: "Versailles chapel", detail: "Organ tuning fork, 1795" },
  {
    id: "bell-cologne",
    hz: 128,
    about: true,
    name: "Cologne Cathedral",
    detail: "St. Peter's Bell, a low\u00a0C",
    // Measured partials: C −8, c⁰ −2, e♭⁰ +3, g♭⁰ +2 against a strike note of c⁰ −5 (sixteenths of a semitone).
    bell: [0.4946, 1.0109, 1.2241, 1.4504, 2, 3, 4],
  },
  {
    id: "bell-notre-dame",
    hz: 92.5,
    about: true,
    name: "Notre-Dame, Paris",
    detail: "The Emmanuel bell, a low\u00a0F♯",
    // Typical partials of a church bell.
    bell: [0.5, 1, 1.183, 1.506, 2, 3, 4],
  },
];
