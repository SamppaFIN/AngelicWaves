/** The five tones in Hz. Their names and meanings are in lib/text.ts. */
export const TONES = [432, 528, 639, 741, 963] as const;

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
  for (const tone of TONES) {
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

/** Position on the halo: one turn is one octave, 432 Hz is at the top, clockwise is higher. 0..1 */
export function haloTurn(hz: number): number {
  const turn = Math.log2(hz / 432) % 1;
  return turn < 0 ? turn + 1 : turn;
}
