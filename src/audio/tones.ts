export interface Tone {
  hz: number;
  name: string;
  /** What the sound-healing tradition says. Presented as tradition, not as fact. */
  tradition: string;
}

export const TONES: readonly Tone[] = [
  { hz: 432, name: "Grounding", tradition: "Called the Earth's tone. Used to settle down and feel steady." },
  { hz: 528, name: "Transformation", tradition: "Called the miracle tone. Tied to change, love and fresh starts." },
  { hz: 639, name: "Connection", tradition: "Used for relationships, understanding and harmony between people." },
  { hz: 741, name: "Intuition", tradition: "Used for clear thinking, self-expression and solving problems." },
  { hz: 963, name: "Spirit", tradition: "Called the tone of the divine. Used for prayer and meditation." },
];

export const toneName = (hz: number) => TONES.find((t) => t.hz === hz)?.name ?? "";

export interface MatchOptions {
  /** Allowed distance in Hz, measured in the tone's own octave. */
  tolerance: number;
  /** Also accept the tone sung one or more octaves higher or lower. */
  octaves: boolean;
}

export interface Match {
  tone: number;
  /** 0 = the tone itself, -1 = one octave below, 1 = one above. */
  octave: number;
  /** The tone in the octave that was heard. */
  target: number;
  /** Heard frequency minus target, in Hz. */
  offset: number;
  hit: boolean;
}

/** Finds the tone closest in pitch to `hz` and says whether it is close enough to count. */
export function nearestTone(hz: number, { tolerance, octaves }: MatchOptions): Match {
  let best: Match | undefined;
  let bestDistance = Infinity;
  for (const { hz: tone } of TONES) {
    const octave = octaves ? Math.round(Math.log2(hz / tone)) : 0;
    const target = tone * 2 ** octave;
    const distance = Math.abs(Math.log2(hz / target));
    if (distance < bestDistance) {
      bestDistance = distance;
      const offset = hz - target;
      best = { tone, octave, target, offset, hit: Math.abs(offset) / 2 ** octave <= tolerance };
    }
  }
  return best!;
}

export function octaveLabel(octave: number): string {
  if (octave === 0) return "";
  const n = Math.abs(octave);
  return `${n === 1 ? "one octave" : `${n} octaves`} ${octave < 0 ? "below" : "above"}`;
}

/** Position on the halo: one turn is one octave, 432 Hz is at the top, clockwise is higher. 0..1 */
export function haloTurn(hz: number): number {
  const turn = Math.log2(hz / 432) % 1;
  return turn < 0 ? turn + 1 : turn;
}

const NOTES = ["C", "C♯", "D", "E♭", "E", "F", "F♯", "G", "A♭", "A", "B♭", "B"];

/** Nearest note in standard tuning (A4 = 440 Hz), e.g. "A4 −32 cents". */
export function noteLabel(hz: number): string {
  const midi = 69 + 12 * Math.log2(hz / 440);
  const nearest = Math.round(midi);
  const cents = Math.round((midi - nearest) * 100);
  const name = `${NOTES[((nearest % 12) + 12) % 12]}${Math.floor(nearest / 12) - 1}`;
  if (cents === 0) return name;
  return `${name} ${cents > 0 ? "+" : "−"}${Math.abs(cents)} cents`;
}
