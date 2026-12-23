import { useState } from "react";
import { ShareButton } from "../components/ShareButton";
import { Totals } from "../components/Totals";
import { VoiceFigures } from "../components/VoiceFigures";
import type { Session } from "../lib/session";
import { useText } from "../lib/text";

interface JournalProps {
  sessions: Session[];
  onChange: (sessions: Session[]) => void;
}

export function Journal({ sessions, onChange }: JournalProps) {
  const { t } = useText();
  const [removed, setRemoved] = useState<Session | null>(null);

  const remove = (session: Session) => {
    onChange(sessions.filter((s) => s !== session));
    setRemoved(session);
  };
  const undo = () => {
    if (removed) onChange([...sessions, removed].sort((a, b) => b.startedAt - a.startedAt));
    setRemoved(null);
  };

  return (
    <div className="journal">
      <header className="page-head">
        <h1>{t.pages[2]}</h1>
        <p>{sessions.length ? t.journalIntro : t.journalEmpty}</p>
        {!sessions.length && !removed && (
          <a className="button primary" href="#/">
            {t.goListen}
          </a>
        )}
      </header>
      {removed && (
        <p className="undo" role="status">
          {t.deleted} <button onClick={undo}>{t.undo}</button>
        </p>
      )}
      <ol className="sessions">
        {sessions.map((session) => (
          <li key={session.startedAt}>
            <SessionBody session={session} />
            <div className="actions">
              <ShareButton session={session} />
              <button className="quiet" onClick={() => remove(session)}>
                {t.remove}
              </button>
            </div>
          </li>
        ))}
      </ol>
    </div>
  );
}

export function SessionBody({ session }: { session: Session }) {
  const { t, date, duration } = useText();
  return (
    <>
      <h2>{date(session.startedAt)}</h2>
      <p className="small">{t.listenedFor(duration(session.seconds))}</p>
      {session.note && <p className="note">{session.note}</p>}
      {session.voice && <VoiceFigures voice={session.voice} />}
      {session.totals.length > 0 && <Totals totals={session.totals} />}
    </>
  );
}
