import { decodeSession } from "../lib/session";
import { useText } from "../lib/text";
import { SessionBody } from "./Journal";

export function Shared({ code }: { code: string }) {
  const { t } = useText();
  const session = decodeSession(code);
  return (
    <div className="journal">
      <header className="page-head">
        <h1>{session ? t.sharedTitle : t.brokenTitle}</h1>
        <p>{session ? t.sharedText : t.brokenText}</p>
        <a className="button primary" href="#/">
          {t.tryIt}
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
