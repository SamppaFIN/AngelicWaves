import { useState } from "react";
import { TONES, noteLabel } from "../audio/tones";
import type { Player } from "../audio/usePlayer";

const FREE = "free";
const ALL = Object.fromEntries(TONES.map(({ hz }) => [String(hz), hz]));

export function Tones({ player }: { player: Player }) {
  const { playing, set, toggle, volume, setVolume } = player;
  const [free, setFree] = useState(440);
  const freeOn = FREE in playing;
  const allOn = TONES.every(({ hz }) => String(hz) in playing);

  const changeFree = (hz: number) => {
    setFree(hz);
    if (freeOn) set({ [FREE]: hz });
  };

  return (
    <div className="tones">
      <header className="page-head">
        <h1>Hear the tones</h1>
        <p>Play one to learn its pitch, then find it with your voice. Start with the volume low: steady tones sound louder than music.</p>
      </header>

      <div className="altar">
        {TONES.map(({ hz, name, tradition }) => (
          <button key={hz} className="arch" aria-pressed={String(hz) in playing} onClick={() => toggle(String(hz), hz)}>
            <span className="arch-hz">{hz}</span>
            <span className="arch-name">{name}</span>
            <span className="arch-text">{tradition}</span>
            <span className="arch-note">{noteLabel(hz)}</span>
            <span className="arch-state">{String(hz) in playing ? "Stop" : "Play"}</span>
          </button>
        ))}
      </div>

      <div className="mixer">
        <div className="field">
          <label htmlFor="volume">Volume</label>
          <input id="volume" type="range" min={0} max={1} step={0.01} value={volume} onChange={(e) => setVolume(+e.target.value)} />
          <button aria-pressed={allOn} onClick={() => set(allOn ? {} : ALL)}>
            {allOn ? "Stop all five" : "Play all five together"}
          </button>
        </div>
        <div className="field">
          <label htmlFor="free">
            Any frequency: <strong>{free} Hz</strong> <span className="small">{noteLabel(free)}</span>
          </label>
          <input id="free" type="range" min={100} max={1200} value={free} onChange={(e) => changeFree(+e.target.value)} />
          <button aria-pressed={freeOn} onClick={() => toggle(FREE, free)}>
            {freeOn ? "Stop" : `Play ${free} Hz`}
          </button>
        </div>
      </div>
    </div>
  );
}
