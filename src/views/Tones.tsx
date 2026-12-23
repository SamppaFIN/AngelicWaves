import { useState } from "react";
import { TONES } from "../audio/tones";
import type { Player } from "../audio/usePlayer";
import { useText } from "../lib/text";

const FREE = "free";
const ALL = Object.fromEntries(TONES.map((hz) => [String(hz), hz]));

export function Tones({ player }: { player: Player }) {
  const { t, note } = useText();
  const { playing, set, toggle, volume, setVolume } = player;
  const [free, setFree] = useState(440);
  const freeOn = FREE in playing;
  const allOn = TONES.every((hz) => String(hz) in playing);

  const changeFree = (hz: number) => {
    setFree(hz);
    if (freeOn) set({ [FREE]: hz });
  };

  return (
    <div className="tones">
      <header className="page-head">
        <h1>{t.tonesTitle}</h1>
        <p>{t.tonesIntro}</p>
      </header>

      <div className="altar">
        {TONES.map((hz) => (
          <button key={hz} className="arch" aria-pressed={String(hz) in playing} onClick={() => toggle(String(hz), hz)}>
            <span className="arch-hz">{hz}</span>
            <span className="arch-name">{t.tones[hz]![0]}</span>
            <span className="arch-text">{t.tones[hz]![1]}</span>
            <span className="arch-note">{note(hz)}</span>
            <span className="arch-state">{String(hz) in playing ? t.stop : t.play}</span>
          </button>
        ))}
      </div>

      <div className="mixer">
        <div className="field">
          <label htmlFor="volume">{t.volume}</label>
          <input id="volume" type="range" min={0} max={1} step={0.01} value={volume} onChange={(e) => setVolume(+e.target.value)} />
          <button aria-pressed={allOn} onClick={() => set(allOn ? {} : ALL)}>
            {allOn ? t.stopAll : t.playAll}
          </button>
        </div>
        <div className="field">
          <label htmlFor="free">
            {t.anyFrequency} <strong>{free} Hz</strong> <span className="small">{note(free)}</span>
          </label>
          <input id="free" type="range" min={100} max={1200} value={free} onChange={(e) => changeFree(+e.target.value)} />
          <button aria-pressed={freeOn} onClick={() => toggle(FREE, free)}>
            {freeOn ? t.stop : t.playHz(free)}
          </button>
        </div>
      </div>
    </div>
  );
}
