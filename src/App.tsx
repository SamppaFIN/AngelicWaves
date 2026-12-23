import { useCallback, useEffect, useState, useSyncExternalStore } from "react";
import { TONES } from "./audio/tones";
import { useListening } from "./audio/useListening";
import { usePlayer } from "./audio/usePlayer";
import type { Session } from "./lib/session";
import { LanguageContext, MESSAGES, formatNumber } from "./lib/text";
import { useMood } from "./mood/useMood";
import { type Settings, loadJournal, loadSettings, saveJournal, saveSettings } from "./lib/storage";
import { Background } from "./views/Background";
import { Journal } from "./views/Journal";
import { Listen } from "./views/Listen";
import { Shared } from "./views/Shared";
import { Tones } from "./views/Tones";

const PAGES = ["/", "/tones", "/journal", "/background"];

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
  const mood = useMood(settings.mood, listening.status === "listening" ? listening.microphone : null, settings.language);
  const player = usePlayer();
  const sounding = Object.values(player.playing);

  const shared = route.startsWith("/s/") ? route.slice(3) : null;
  const page = PAGES.includes(route) ? route : "/";
  const { language } = settings;
  const other = language === "fi" ? "en" : "fi";
  const t = MESSAGES[language];

  useEffect(() => {
    scrollTo(0, 0);
  }, [page, shared]);
  useEffect(() => {
    const title = shared !== null ? t.sharedPage : page === "/" ? "" : t.pages[PAGES.indexOf(page)];
    document.title = title ? `${title} · AngelicVoices` : "AngelicVoices";
    document.documentElement.lang = language;
  }, [page, shared, t, language]);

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
    <LanguageContext value={language}>
      <header className="top">
        <a className="wordmark" href="#/">
          AngelicVoices
        </a>
        <nav aria-label={t.pagesLabel}>
          {PAGES.map((path, i) => (
            <a key={path} href={`#${path}`} aria-current={shared === null && path === page ? "page" : undefined}>
              {t.pages[i]}
              {path === "/" && listening.status === "listening" && page !== "/" && <span className="live-dot" title={t.listening[0]} />}
            </a>
          ))}
        </nav>
        <button className="language" lang={other} onClick={() => changeSettings({ ...settings, language: other })}>
          {MESSAGES[other].switchTo}
        </button>
      </header>

      <main>
        {shared !== null ? (
          <Shared code={shared} />
        ) : page === "/tones" ? (
          <Tones player={player} />
        ) : page === "/journal" ? (
          <Journal sessions={sessions} onChange={changeSessions} />
        ) : page === "/background" ? (
          <Background />
        ) : (
          <Listen
            listening={listening}
            mood={mood}
            player={player}
            settings={settings}
            onSettings={changeSettings}
            saved={sessions.some((s) => s.startedAt === listening.finished?.startedAt)}
            onSave={(session) => changeSessions([session, ...sessions])}
          />
        )}
      </main>

      {sounding.length > 0 && page !== "/tones" && (
        <div className="now-playing" role="status">
          {t.playing(sounding.length === TONES.length ? t.allFive : `${formatNumber(sounding[0]!, sounding[0]! % 1 ? 1 : 0, language)} Hz`)}
          <button onClick={() => player.set({})}>{t.stop}</button>
        </div>
      )}

      <footer>© 2025 Aurora (AI) &amp; Infinite</footer>
    </LanguageContext>
  );
}
