import { useText } from "../lib/text";
import type { Mood } from "../mood/mood.worker";
import { canRecognise } from "../mood/recogniser";
import type { MoodState, Phrase } from "../mood/useMood";

const MOODS: Mood[] = ["positive", "neutral", "negative"];
const SIGNS: Record<Mood, string> = { positive: "+", neutral: "·", negative: "−" };
/** Phrases shown while listening. */
const LATEST = 4;

interface MoodPanelProps {
  state: MoodState;
  enabled: boolean;
  onEnable: (enabled: boolean) => void;
  listening: boolean;
  /** Seconds of voice are being heard although no words come through. */
  wordless: boolean;
}

/** The trial of judging the mood of speech: asks first, then shows what is heard. */
export function MoodPanel({ state, enabled, onEnable, listening, wordless }: MoodPanelProps) {
  const { t } = useText();
  const { model, phrases, partial, error, load, remove } = state;
  const latest = phrases.slice(-LATEST);

  return (
    <section className="mood" aria-labelledby="mood">
      <h2 id="mood">
        {t.moodTitle} <span className="tag">{t.trial}</span>
      </h2>
      {!enabled ? (
        <>
          <p>{t.moodIntro}</p>
          {canRecognise() ? (
            <>
              <ul className="terms">
                <li>{t.moodService}</li>
                <li>{t.moodDownload}</li>
                <li>{t.moodPermission}</li>
              </ul>
              <div className="actions">
                <button
                  onClick={() => {
                    onEnable(true);
                    load();
                  }}
                >
                  {t.moodOn}
                </button>
              </div>
            </>
          ) : (
            <p className="small">{t.moodUnsupported}</p>
          )}
        </>
      ) : (
        <>
          <MoodShares phrases={phrases} />
          {model.state === "loading" && (
            <p>
              <progress max={1} value={model.share} aria-label={t.moodTitle} />
              {t.moodLoading(Math.floor(model.share * 100))}
            </p>
          )}
          {model.state === "failed" && (
            <p role="alert">
              {t.moodFailed}{" "}
              <button className="quiet" onClick={load}>
                {t.moodRetry}
              </button>
            </p>
          )}
          {error && <p role="alert">{t.moodErrors[error]}</p>}
          {listening && !error && (
            <>
              <ol className="phrases">
                {latest.map(({ id, text, mood }) => (
                  <li key={id}>
                    <span className={`sign ${mood ?? ""}`} title={mood && t.moods[mood]}>
                      {mood ? SIGNS[mood] : "…"}
                    </span>
                    <span>{text}</span>
                    {mood && <span className="visually-hidden">{t.moods[mood]}</span>}
                  </li>
                ))}
                {partial && <li className="partial">{partial}</li>}
              </ol>
              {!phrases.length && !partial && <p>{wordless ? t.moodNoWords : t.moodWaiting}</p>}
              <p className="small">
                {t.moodSent} {t.moodNotKept}
              </p>
            </>
          )}
          {!listening && !phrases.length && model.state !== "loading" && <p>{t.moodIsOn}</p>}
          {!listening && (
            <div className="actions">
              <button
                className="quiet"
                onClick={() => {
                  onEnable(false);
                  remove();
                }}
              >
                {t.moodOff}
              </button>
            </div>
          )}
        </>
      )}
    </section>
  );
}

/** How the phrases divide between the three moods. */
function MoodShares({ phrases }: { phrases: Phrase[] }) {
  const { t } = useText();
  const count = (mood: Mood) => phrases.filter((phrase) => phrase.mood === mood).length;
  const [positive, neutral, negative] = MOODS.map(count) as [number, number, number];
  const judged = positive + neutral + negative;
  if (!judged) return null;
  const most = Math.max(positive, neutral, negative);
  const verdict = positive === most && negative === most ? "mixed" : positive === most ? "positive" : negative === most ? "negative" : "neutral";
  return (
    <div className="shares">
      <p className="mostly">{t.mostly[verdict]}</p>
      <div className="share-bar" aria-hidden="true">
        {MOODS.filter(count).map((mood) => (
          <span key={mood} className={mood} style={{ flexGrow: count(mood) }} />
        ))}
      </div>
      <ul className="share-key">
        {MOODS.map((mood) => (
          <li key={mood}>
            <span className={`sign ${mood}`}>{SIGNS[mood]}</span>
            {t.moods[mood]} <strong>{count(mood)}</strong>
          </li>
        ))}
      </ul>
    </div>
  );
}
