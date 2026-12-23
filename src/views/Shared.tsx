import { decodeSession } from "../lib/session";
import { SessionBody } from "./Journal";

export function Shared({ code }: { code: string }) {
  const session = decodeSession(code);
  return (
    <div className="journal">
      <header className="page-head">
        <h1>{session ? "A shared session" : "This link is incomplete"}</h1>
        <p>
          {session
            ? "Someone held these tones and sent you the result."
            : "The session is stored in the link itself, and part of it is missing. Ask for the link again, and copy all of it."}
        </p>
        <a className="button primary" href="#/">
          Try it yourself
        </a>
      </header>
      {session && (
        <div className="sessions">
          <div className="one">
            <SessionBody session={session} />
          </div>
        </div>
      )}
    </div>
  );
}
