import { useState } from "react";
import { CHURCH_SOUNDS } from "../audio/church";
import type { Match } from "../audio/tones";
import type { PitchTrack } from "../audio/track";
import type { Listening, Snapshot } from "../audio/useListening";
import type { Player } from "../audio/usePlayer";
import { Echo } from "../components/Echo";
import { Halo } from "../components/Halo";
import { MoodPanel } from "../components/MoodPanel";
import { PitchChart } from "../components/PitchChart";
import { ShareButton } from "../components/ShareButton";
import { Totals } from "../components/Totals";
import { VoiceFigures } from "../components/VoiceFigures";
import { MAX_NOTE, type Session } from "../lib/session";
import type { Settings } from "../lib/storage";
import { useText } from "../lib/text";
import type { MoodState } from "../mood/useMood";

const clock = (seconds: number) => `${Math.floor(seconds / 60)}:${String(Math.floor(seconds % 60)).padStart(2, "0")}`;

interface ListenProps {
  listening: Listening;
  mood: MoodState;
  player: Player;
  settings: Settings;
  onSettings: (settings: Settings) => void;
  /** The finished session is already in the journal. */
  saved: boolean;
  onSave: (session: Session) => boolean;
}

export function Listen({ listening, mood, player, settings, onSettings, saved, onSave }: ListenProps) {
  const { t, num } = useText();
  const { status, source, error, snapshot, finished, live, rays, track, start, stop } = listening;
  const on = status === "listening";
  const { hz, match, last, held } = snapshot;
  const moodPanel = (
    <MoodPanel
      state={mood}
      enabled={settings.mood}
      onEnable={(enabled) => onSettings({ ...settings, mood: enabled })}
      listening={on && source === "microphone"}
      wordless={snapshot.voice !== null && snapshot.seconds > 15}
    />
  );

  return (
    <div className="listen">
      <section className="stage" aria-label={t.dial}>
        <Halo live={live} rays={rays} active={on} player={player}>
          {on && hz ? (
            <>
              <p className="reading">
                {num(hz, 1)} <span>Hz</span>
              </p>
              <p className="verdict">{match?.hit ? t.tones[match.tone]![0] : "\u00a0"}</p>
            </>
          ) : last ? (
            <div className="last">
              <p className="reading">
                {num(last.hz, 1)} <span>Hz</span>
              </p>
              <p className="verdict">{t.lastHeard}</p>
            </div>
          ) : (
            <Echo awake={on} />
          )}
        </Halo>
      </section>

      <section className="panel">
        {finished ? (
          <Finished key={finished.startedAt} session={finished} track={track} saved={saved} onSave={onSave} onClose={listening.clearFinished} />
        ) : (
          <>
            <Guidance listening={on} snapshot={snapshot} demo={source === "demo"} octaves={settings.octaves} />
            {error && (
              <div className="notice" role="alert">
                <strong>{t.errors[error][0]}</strong>
                <p>{t.errors[error][1]}</p>
              </div>
            )}
          </>
        )}

        <div className="actions">
          {status === "idle" ? (
            <>
              <button className={finished && !saved ? "" : "primary"} onClick={() => start("microphone")}>
                {finished ? t.again : error ? t.retry : t.start}
              </button>
              {!finished && <button onClick={() => start("demo")}>{t.watchDemo}</button>}
            </>
          ) : (
            <button className="primary" onClick={stop}>
              {status === "starting" ? t.cancel : source === "demo" ? t.endDemo : t.stop}
            </button>
          )}
        </div>

        {on ? (
          <>
            {Object.keys(player.playing).length > 0 && source === "microphone" && (
              <p className="small">{t.playingMeanwhile}</p>
            )}
            <h2>
              {source === "demo" ? t.demo : t.session} <span className="clock">{clock(snapshot.seconds)}</span>
            </h2>
            <PitchChart track={track} voice={snapshot.voice} seconds={snapshot.seconds} live />
            {snapshot.voice && <VoiceFigures voice={snapshot.voice} />}
            {settings.mood && source === "microphone" && moodPanel}
            <Totals totals={snapshot.totals} all />
          </>
        ) : (
          !finished && (
            <p className="small">
              {t.about} {settings.mood ? t.moodSent : t.privacy}
            </p>
          )
        )}

        {finished && mood.phrases.length > 0 && moodPanel}
        {!finished && <ChurchSounds player={player} />}
        {!finished && !on && moodPanel}
        {!finished && <SettingsPanel settings={settings} onChange={onSettings} />}
      </section>

      <p className="visually-hidden" aria-live="polite">
        {on && match?.hit && held >= 0.5 ? t.announce(match.tone) : ""}
      </p>
    </div>
  );
}

interface GuidanceProps {
  listening: boolean;
  snapshot: Snapshot;
  demo: boolean;
  octaves: boolean;
}

/** Advice on the note being held. Speech moves too fast for that, so it gets a summary that changes slowly. */
function Guidance({ listening, snapshot, demo, octaves }: GuidanceProps) {
  const { t, num, duration } = useText();
  const { last, held, sung, voice, trouble } = snapshot;
  const match = snapshot.match ?? last?.match;
  const toneAt = ({ tone, octave, target }: Match) => t.toneAt(tone, octave, String(num(target, target % 1 ? 1 : 0)));

  let [title, text] = t.ready;
  if (listening && sung && match) {
    if (match.hit) {
      title = `${match.tone} Hz${match.octave ? `, ${t.octave(match.octave)}` : ""}`;
      text = held >= 0.5 ? t.held(duration(held)) : t.hit;
    } else {
      const distance = Math.abs(match.offset);
      title = t.slide(match.offset < 0, num(distance, distance < 10 ? 1 : 0));
      text = t.nearest(toneAt(match));
      if (!octaves && distance > 150) text += ` ${t.tryOctaves}`;
    }
  } else if (listening && voice) {
    title = t.typical(num(voice.typical));
    text = `${t.usual(num(voice.low), num(voice.high))} ${t.holdOne}`;
  } else if (listening && trouble) {
    [title, text] = t[trouble];
  } else if (listening) {
    [title, text] = demo ? [t.demoStarting, ""] : t.listening;
  } else if (last) {
    title = `${t.lastHeard} ${num(last.hz, 1)} Hz`;
    text = last.match.hit ? t.was(toneAt(last.match)) : t.nearest(toneAt(last.match));
  }
  if (demo && listening && match) text += ` ${t.demoNote}`;
  return (
    <div className="guidance">
      <h1>{title}</h1>
      <p>{text}</p>
    </div>
  );
}

interface FinishedProps {
  session: Session;
  track: PitchTrack;
  saved: boolean;
  onSave: (session: Session) => boolean;
  onClose: () => void;
}

function Finished({ session, track, saved, onSave, onClose }: FinishedProps) {
  const { t, num } = useText();
  const { totals, voice } = session;
  const [note, setNote] = useState("");
  const [failed, setFailed] = useState(false);
  const withNote = { ...session, note: note.trim() };
  return (
    <div className="finished">
      <h1>{totals.length ? t.heldTones(totals.length) : t.typical(num(voice!.typical))}</h1>
      <PitchChart track={track} voice={voice} seconds={session.seconds} />
      {voice && <VoiceFigures voice={voice} />}
      {totals.length > 0 && <Totals totals={totals} />}
      {saved ? (
        <p role="status">
          {t.saved} <a href="#/journal">{t.openJournal}</a>
        </p>
      ) : (
        <>
          <label htmlFor="note">{t.note}</label>
          <textarea id="note" rows={2} maxLength={MAX_NOTE} value={note} onChange={(e) => setNote(e.target.value)} placeholder={t.notePlaceholder} />
          {failed && <p role="alert">{t.cantSave}</p>}
          <div className="actions">
            <button className="primary" onClick={() => setFailed(!onSave(withNote))}>
              {t.save}
            </button>
            <ShareButton session={withNote} />
            <button className="quiet" onClick={onClose}>
              {t.discard}
            </button>
          </div>
        </>
      )}
    </div>
  );
}

function ChurchSounds({ player }: { player: Player }) {
  const { t, num } = useText();
  return (
    <section className="church" aria-labelledby="church">
      <h2 id="church">{t.churchTitle}</h2>
      <div className="church-grid">
        {CHURCH_SOUNDS.map(({ id, hz, about, bell }) => (
          <button key={id} aria-pressed={id in player.playing} onClick={() => player.toggle(id, hz, bell ?? "organ")}>
            <span className="church-hz">
              {about && <span className="about">{t.approx} </span>}
              {num(hz, hz % 1 ? 1 : 0)} Hz
            </span>
            <span className="church-name">{t.church[id]![0]}</span>
            <span className="church-detail">{t.church[id]![1]}</span>
          </button>
        ))}
      </div>
      <p className="small">
        {t.churchNote} <a href="#/background">{t.churchSources}</a>
      </p>
    </section>
  );
}

function SettingsPanel({ settings, onChange }: { settings: Settings; onChange: (settings: Settings) => void }) {
  const { t } = useText();
  return (
    <details className="settings">
      <summary>{t.settings}</summary>
      <Choice
        legend={t.tolerance}
        value={settings.tolerance}
        options={[
          [2, "± 2 Hz"],
          [5, "± 5 Hz"],
          [7, "± 7 Hz"],
        ]}
        onChange={(tolerance) => onChange({ ...settings, tolerance })}
      />
      <Choice
        legend={t.sensitivity}
        value={settings.sensitivity}
        options={[
          ["low", t.low],
          ["medium", t.medium],
          ["high", t.high],
        ]}
        onChange={(sensitivity) => onChange({ ...settings, sensitivity })}
      />
      <label className="check">
        <input type="checkbox" checked={settings.octaves} onChange={(e) => onChange({ ...settings, octaves: e.target.checked })} />
        <span>
          {t.octaves}
          <small>{t.octavesHelp}</small>
        </span>
      </label>
    </details>
  );
}

interface ChoiceProps<T extends string | number> {
  legend: string;
  value: T;
  options: [value: T, label: string][];
  onChange: (value: T) => void;
}

function Choice<T extends string | number>({ legend, value, options, onChange }: ChoiceProps<T>) {
  return (
    <fieldset>
      <legend>{legend}</legend>
      <div className="choice">
        {options.map(([option, label]) => (
          <label key={option}>
            <input type="radio" name={legend} checked={option === value} onChange={() => onChange(option)} />
            <span>{label}</span>
          </label>
        ))}
      </div>
    </fieldset>
  );
}
