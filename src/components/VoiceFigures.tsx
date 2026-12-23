import type { Voice } from "../audio/track";
import { useText } from "../lib/text";

/** The typical pitch and usual range. Beside the curve this is also its key. */
export function VoiceFigures({ voice }: { voice: Voice }) {
  const { t, num } = useText();
  return (
    <dl className="figures">
      <div>
        <dt>
          <span className="key-line" />
          {t.typicalKey}
        </dt>
        <dd>{num(voice.typical)} Hz</dd>
      </div>
      <div>
        <dt>
          <span className="key-band" />
          {t.usualKey}
        </dt>
        <dd>
          {num(voice.low)}–{num(voice.high)} Hz
        </dd>
      </div>
    </dl>
  );
}
