import { useState } from "react";
import { CHURCH_SOUNDS } from "../audio/church";
import type { ListenError } from "../audio/listener";
import { type Match, octaveLabel, toneName } from "../audio/tones";
import type { Heard, Listening } from "../audio/useListening";
import type { Player } from "../audio/usePlayer";
import { Echo } from "../components/Echo";
import { Halo } from "../components/Halo";
import { ShareButton } from "../components/ShareButton";
import { Totals } from "../components/Totals";
import { MAX_NOTE, type Session, formatDuration } from "../lib/session";
import type { Settings } from "../lib/storage";

const ERRORS: Record<ListenError, [title: string, help: string]> = {
  denied: [
    "The microphone is blocked",
    "Allow it for this site: tap the icon beside the web address, set Microphone to Allow, then try again.",
  ],
  missing: ["No microphone found", "Connect one, or check that it is switched on in your system settings, then try again."],
  busy: ["Another app is using the microphone", "Close calls or recorders that may be using it, then try again."],
  unsupported: ["This browser can't use the microphone here", "Open the page over https in a current version of Chrome, Edge, Firefox or Safari."],
  lost: ["The microphone was disconnected", "Listening has stopped. Connect it again and start over."],
  failed: ["The microphone didn't start", "Reload the page and try again. If it still fails, try another browser."],
};

const clock = (seconds: number) => `${Math.floor(seconds / 60)}:${String(Math.floor(seconds % 60)).padStart(2, "0")}`;

interface ListenProps {
  listening: Listening;
  player: Player;
  settings: Settings;
  onSettings: (settings: Settings) => void;
  /** The finished session is already in the journal. */
  saved: boolean;
  onSave: (session: Session) => boolean;
}

export function Listen({ listening, player, settings, onSettings, saved, onSave }: ListenProps) {
  const { status, source, error, snapshot, finished, live, rays, start, stop } = listening;
  const on = status === "listening";
  const { hz, match, last, held } = snapshot;

  return (
    <div className="listen">
      <section className="stage" aria-label="Pitch dial">
        <Halo live={live} rays={rays} active={on} player={player}>
          {on && hz ? (
            <>
              <p className="reading">
                {hz.toFixed(1)} <span>Hz</span>
              </p>
              <p className="verdict">{match?.hit ? toneName(match.tone) : "\u00a0"}</p>
            </>
          ) : last ? (
            <div className="last">
              <p className="reading">
                {last.hz.toFixed(1)} <span>Hz</span>
              </p>
              <p className="verdict">Last heard</p>
            </div>
          ) : (
            <Echo awake={on} />
          )}
        </Halo>
      </section>

      <section className="panel">
        {finished ? (
          <Finished key={finished.startedAt} session={finished} saved={saved} onSave={onSave} onClose={listening.clearFinished} />
        ) : (
          <>
            <Guidance listening={on} match={hz ? match : null} last={last} held={held} demo={source === "demo"} trouble={snapshot.trouble} octaves={settings.octaves} />
            {error && (
              <div className="notice" role="alert">
                <strong>{ERRORS[error][0]}</strong>
                <p>{ERRORS[error][1]}</p>
              </div>
            )}
          </>
        )}

        <div className="actions">
          {status === "idle" ? (
            <>
              <button className={finished && !saved ? "" : "primary"} onClick={() => start("microphone")}>
                {finished ? "Listen again" : error ? "Try again" : "Start listening"}
              </button>
              {!finished && <button onClick={() => start("demo")}>Watch a demo</button>}
            </>
          ) : (
            <button className="primary" onClick={stop}>
              {status === "starting" ? "Cancel" : source === "demo" ? "End demo" : "Stop"}
            </button>
          )}
        </div>

        {on ? (
          <>
            {Object.keys(player.playing).length > 0 && source === "microphone" && (
              <p className="small">A tone is playing. Use headphones, or the microphone will hear it too.</p>
            )}
            <h2>
              {source === "demo" ? "Demo" : "This session"} <span className="clock">{clock(snapshot.seconds)}</span>
            </h2>
            <Totals totals={snapshot.totals} all />
          </>
        ) : (
          !finished && <p className="small">Tap a number on the halo to hear that tone. Sound is measured on this device: nothing is recorded or sent anywhere.</p>
        )}

        {!finished && <ChurchSounds player={player} />}
        {!finished && <SettingsPanel settings={settings} onChange={onSettings} />}
      </section>

      <p className="visually-hidden" aria-live="polite">
        {on && match?.hit && held >= 0.5 ? `${match.tone} hertz` : ""}
      </p>
    </div>
  );
}

/** "528 Hz", or "528 Hz, one octave below at 264 Hz". */
const toneAt = ({ tone, octave, target }: Match) =>
  `${tone} Hz${octave ? `, ${octaveLabel(octave)} at ${+target.toFixed(1)} Hz` : ""}`;

interface GuidanceProps {
  listening: boolean;
  match: Match | null;
  last: Heard | null;
  held: number;
  demo: boolean;
  trouble: "silent" | "unclear" | null;
  octaves: boolean;
}

function Guidance({ listening, match, last, held, demo, trouble, octaves }: GuidanceProps) {
  let title = "Find the five tones";
  let text = "Hum, sing, whistle or play a note, and the halo shows how close you are.";
  if (listening && match) {
    const where = match.octave ? `, ${octaveLabel(match.octave)}` : "";
    if (match.hit) {
      title = `${match.tone} Hz${where}`;
      text = held >= 0.5 ? `Held for ${formatDuration(held)}. Keep going.` : "That's it. Hold it there.";
    } else {
      const distance = Math.abs(match.offset);
      title = `Slide ${match.offset > 0 ? "down" : "up"} ${distance.toFixed(distance < 10 ? 1 : 0)} Hz`;
      text = `The nearest tone is ${toneAt(match)}.`;
      if (!octaves && distance > 150) text += " You can also count other octaves in the settings.";
    }
  } else if (last) {
    title = `Last heard ${last.hz.toFixed(1)} Hz`;
    text = last.match.hit ? `That was ${toneAt(last.match)}.` : `The nearest tone is ${toneAt(last.match)}.`;
  } else if (listening && trouble === "silent") {
    title = "Very little sound is coming in";
    text = "Move closer to the microphone, or set its sensitivity to high below.";
  } else if (listening && trouble === "unclear") {
    title = "No clear note yet";
    text = "There is sound, but no steady pitch. Try one long hum or whistle.";
  } else if (listening) {
    title = demo ? "Starting the demo" : "Listening";
    text = demo ? "" : "Hum, sing, whistle or play one steady note.";
  }
  if (demo && listening && match) text += " This is a made-up signal, not your microphone.";
  return (
    <div className="guidance">
      <h1>{title}</h1>
      <p>{text}</p>
    </div>
  );
}

interface FinishedProps {
  session: Session;
  saved: boolean;
  onSave: (session: Session) => boolean;
  onClose: () => void;
}

function Finished({ session, saved, onSave, onClose }: FinishedProps) {
  const [note, setNote] = useState("");
  const [failed, setFailed] = useState(false);
  const withNote = { ...session, note: note.trim() };
  return (
    <div className="finished">
      <h1>You held {session.totals.length === 1 ? "one tone" : `${session.totals.length} tones`}</h1>
      <Totals totals={session.totals} />
      {saved ? (
        <p role="status">
          Saved. <a href="#/journal">Open the journal</a>
        </p>
      ) : (
        <>
          <label htmlFor="note">Note</label>
          <textarea id="note" rows={2} maxLength={MAX_NOTE} value={note} onChange={(e) => setNote(e.target.value)} placeholder="Singing bowl, evening, kitchen" />
          {failed && <p role="alert">This browser isn't letting the page store anything, so the session can't be saved. You can still share it as a link.</p>}
          <div className="actions">
            <button className="primary" onClick={() => setFailed(!onSave(withNote))}>
              Save to journal
            </button>
            <ShareButton session={withNote} />
            <button className="quiet" onClick={onClose}>
              Discard
            </button>
          </div>
        </>
      )}
    </div>
  );
}

function ChurchSounds({ player }: { player: Player }) {
  return (
    <section className="church" aria-labelledby="church">
      <h2 id="church">Sounds of the church</h2>
      <div className="church-grid">
        {CHURCH_SOUNDS.map(({ id, hz, about, name, detail, bell }) => (
          <button key={id} aria-pressed={id in player.playing} onClick={() => player.toggle(id, hz, bell ?? "organ")}>
            <span className="church-hz">
              {about && <span className="about">about </span>}
              {hz} Hz
            </span>
            <span className="church-name">{name}</span>
            <span className="church-detail">{detail}</span>
          </button>
        ))}
      </div>
      <p className="small">
        Made by the app, not recordings. <a href="#/background">Where the numbers come from</a>
      </p>
    </section>
  );
}

function SettingsPanel({ settings, onChange }: { settings: Settings; onChange: (settings: Settings) => void }) {
  return (
    <details className="settings">
      <summary>Settings</summary>
      <Choice
        legend="How close counts"
        value={settings.tolerance}
        options={[
          [2, "± 2 Hz"],
          [5, "± 5 Hz"],
          [7, "± 7 Hz"],
        ]}
        onChange={(tolerance) => onChange({ ...settings, tolerance })}
      />
      <Choice
        legend="Microphone sensitivity"
        value={settings.sensitivity}
        options={[
          ["low", "Low"],
          ["medium", "Medium"],
          ["high", "High"],
        ]}
        onChange={(sensitivity) => onChange({ ...settings, sensitivity })}
      />
      <label className="check">
        <input type="checkbox" checked={settings.octaves} onChange={(e) => onChange({ ...settings, octaves: e.target.checked })} />
        <span>
          Count other octaves
          <small>A low voice can hum 216 Hz for 432 Hz: the same note, one octave below.</small>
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
