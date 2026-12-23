import type { ToneTotal } from "../audio/holds";
import { TONES } from "../audio/tones";
import { formatDuration } from "../lib/session";

/** Time spent on each tone, as bars. */
export function Totals({ totals, all = false }: { totals: ToneTotal[]; all?: boolean }) {
  const most = Math.max(5, ...totals.map((t) => t.seconds));
  const shown = all ? TONES : TONES.filter((tone) => totals.some((t) => t.tone === tone.hz));
  return (
    <ul className="totals">
      {shown.map(({ hz, name }) => {
        const total = totals.find((t) => t.tone === hz);
        return (
          <li key={hz} className={total ? "" : "none"}>
            <span className="total-hz">{hz} Hz</span>
            <span className="total-name">
              {total ? `Heard at ${total.heard.toFixed(1)} Hz, longest hold ${formatDuration(total.longest)}` : name}
            </span>
            <span className="total-time">{total ? formatDuration(total.seconds) : "–"}</span>
            <span className="bar" style={{ inlineSize: `${((total?.seconds ?? 0) / most) * 100}%` }} />
          </li>
        );
      })}
    </ul>
  );
}
