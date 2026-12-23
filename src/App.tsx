import { useCallback, useEffect, useState, useSyncExternalStore } from "react";
import { TONES } from "./audio/tones";
import { useListening } from "./audio/useListening";
import { usePlayer } from "./audio/usePlayer";
import type { Session } from "./lib/session";
import { type Settings, loadJournal, loadSettings, saveJournal, saveSettings } from "./lib/storage";
import { Background } from "./views/Background";
import { Journal } from "./views/Journal";
import { Listen } from "./views/Listen";
import { Shared } from "./views/Shared";
import { Tones } from "./views/Tones";

const PAGES = [
  ["/", "Listen"],
  ["/tones", "Tones"],
  ["/journal", "Journal"],
  ["/background", "Background"],
] as const;

function subscribe(onChange: () => void) {
  addEventListener("hashchange", onChange);
  return () => removeEventListener("hashchange", onChange);
}
const useRoute = () => useSyncExternalStore(subscribe, () => location.hash.slice(1) || "/");

export function App() {
  const route = useRoute();
  const [settings, setSettings] = useState(loadSettings);
  const [sessions, setSessions] = useState(loadJournal);
  const listening = useListening(settings);
  const player = usePlayer();
  const sounding = Object.values(player.playing);

  const shared = route.startsWith("/s/") ? route.slice(3) : null;
  const page = PAGES.find(([path]) => path === route) ?? PAGES[0];

  useEffect(() => {
    scrollTo(0, 0);
    document.title = shared !== null ? "Shared session · AngelicVoices" : page[0] === "/" ? "AngelicVoices" : `${page[1]} · AngelicVoices`;
  }, [page, shared]);

  const changeSettings = useCallback((next: Settings) => {
    setSettings(next);
    saveSettings(next);
  }, []);
  const changeSessions = useCallback((next: Session[]) => {
    const stored = saveJournal(next);
    if (stored) setSessions(next);
    return stored;
  }, []);

  // Another tab may change the journal too.
  useEffect(() => {
    const reload = () => setSessions(loadJournal());
    addEventListener("storage", reload);
    return () => removeEventListener("storage", reload);
  }, []);

  return (
    <>
      <header className="top">
        <a className="wordmark" href="#/">
          AngelicVoices
        </a>
        <nav aria-label="Pages">
          {PAGES.map(([path, label]) => (
            <a key={path} href={`#${path}`} aria-current={shared === null && path === page[0] ? "page" : undefined}>
              {label}
              {path === "/" && listening.status === "listening" && page[0] !== "/" && <span className="live-dot" title="Listening" />}
            </a>
          ))}
        </nav>
      </header>

      <main>
        {shared !== null ? (
          <Shared code={shared} />
        ) : page[0] === "/tones" ? (
          <Tones player={player} />
        ) : page[0] === "/journal" ? (
          <Journal sessions={sessions} onChange={changeSessions} />
        ) : page[0] === "/background" ? (
          <Background />
        ) : (
          <Listen
            listening={listening}
            player={player}
            settings={settings}
            onSettings={changeSettings}
            saved={sessions.some((s) => s.startedAt === listening.finished?.startedAt)}
            onSave={(session) => changeSessions([session, ...sessions])}
          />
        )}
      </main>

      {sounding.length > 0 && page[0] !== "/tones" && (
        <div className="now-playing" role="status">
          Playing {sounding.length === TONES.length ? "all five tones" : `${sounding[0]} Hz`}
          <button onClick={() => player.set({})}>Stop</button>
        </div>
      )}

      <footer>© 2025 Aurora (AI) &amp; Infinite</footer>
    </>
  );
}
