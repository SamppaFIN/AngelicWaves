import { useState } from "react";
import { ShareButton } from "../components/ShareButton";
import { Totals } from "../components/Totals";
import { type Session, formatDate, formatDuration } from "../lib/session";

interface JournalProps {
  sessions: Session[];
  onChange: (sessions: Session[]) => void;
}

export function Journal({ sessions, onChange }: JournalProps) {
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
        <h1>Journal</h1>
        <p>
          {sessions.length
            ? "Your saved sessions. They stay in this browser until you delete them or clear its data."
            : "Nothing saved yet. Listen, hold a tone for a moment, then stop and save the session."}
        </p>
        {!sessions.length && !removed && (
          <a className="button primary" href="#/">
            Go and listen
          </a>
        )}
      </header>
      {removed && (
        <p className="undo" role="status">
          Session deleted. <button onClick={undo}>Undo</button>
        </p>
      )}
      <ol className="sessions">
        {sessions.map((session) => (
          <li key={session.startedAt}>
            <SessionBody session={session} />
            <div className="actions">
              <ShareButton session={session} />
              <button className="quiet" onClick={() => remove(session)}>
                Delete
              </button>
            </div>
          </li>
        ))}
      </ol>
    </div>
  );
}

export function SessionBody({ session }: { session: Session }) {
  return (
    <>
      <h2>{formatDate(session.startedAt)}</h2>
      <p className="small">Listened for {formatDuration(session.seconds)}</p>
      {session.note && <p className="note">{session.note}</p>}
      <Totals totals={session.totals} />
    </>
  );
}
