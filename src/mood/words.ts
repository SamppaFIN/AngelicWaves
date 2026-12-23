export interface WordList {
  tokens: string[];
  /** Pairs of token numbers that may be joined, most important first, as one flat list. */
  merges: number[];
}

const [END, BEGIN, UNKNOWN] = [1, 2, 3];

/** Splits text into the numbered word pieces the mood model was trained on (byte-pair encoding). */
export class WordPieces {
  #numbers = new Map<string, number>();
  /** Pair of tokens → its priority. */
  #ranks = new Map<number, number>();
  #tokens: string[];
  #size: number;

  constructor({ tokens, merges }: WordList) {
    this.#tokens = tokens;
    this.#size = tokens.length;
    tokens.forEach((token, i) => this.#numbers.set(token, i));
    for (let i = 0; i < merges.length; i += 2) this.#ranks.set(merges[i]! * this.#size + merges[i + 1]!, i);
  }

  encode(text: string): number[] {
    const words = text.normalize("NFC").trim().split(/\s+/).filter(Boolean);
    return [BEGIN, ...words.flatMap((word) => this.#word(`▁${word}`)), END];
  }

  #word(word: string): number[] {
    const parts = [...word].flatMap((letter) => this.#numbers.get(letter) ?? this.#bytes(letter));
    for (;;) {
      let [best, at] = [Infinity, -1];
      for (let i = 0; i + 1 < parts.length; i++) {
        const rank = this.#ranks.get(parts[i]! * this.#size + parts[i + 1]!) ?? Infinity;
        if (rank < best) [best, at] = [rank, i];
      }
      if (at < 0) return parts;
      parts.splice(at, 2, this.#numbers.get(this.#tokens[parts[at]!]! + this.#tokens[parts[at + 1]!]!)!);
    }
  }

  /** A letter outside the list is spelled out byte by byte. */
  #bytes(letter: string): number[] {
    return Array.from(new TextEncoder().encode(letter), (byte) => this.#numbers.get(`<0x${byte.toString(16).toUpperCase().padStart(2, "0")}>`) ?? UNKNOWN);
  }
}
