import type { ToneTotal } from "../audio/holds";
import { TONES } from "../audio/tones";
import { useText } from "../lib/text";

/** Time spent on each tone, as bars. */
export function Totals({ totals, all = false }: { totals: ToneTotal[]; all?: boolean }) {
  const { t: text, num, duration } = useText();
  const most = Math.max(5, ...totals.map((t) => t.seconds));
  const shown = all ? TONES : TONES.filter((tone) => totals.some((t) => t.tone === tone));
  return (
    <ul className="totals">
      {shown.map((hz) => {
        const total = totals.find((t) => t.tone === hz);
        return (
          <li key={hz} className={total ? "" : "none"}>
            <span className="total-hz">{hz} Hz</span>
            <span className="total-name">
              {total ? text.heardAt(num(total.heard, 1), duration(total.longest)) : text.tones[hz]![0]}
            </span>
            <span className="total-time">{total ? duration(total.seconds) : "–"}</span>
            <span className="bar" style={{ inlineSize: `${((total?.seconds ?? 0) / most) * 100}%` }} />
          </li>
        );
      })}
    </ul>
  );
}
