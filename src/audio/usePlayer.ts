import { useEffect, useMemo, useRef, useState } from "react";
import { TonePlayer } from "./player";

export interface Player {
  /** What is sounding now: name → Hz. */
  playing: Record<string, number>;
  /** Starts the tone on its own, or stops it if it was already the one playing. */
  toggle(id: string, hz: number): void;
  set(tones: Record<string, number>): void;
  volume: number;
  setVolume(volume: number): void;
}

export function usePlayer(): Player {
  const player = useRef<TonePlayer>(null);
  player.current ??= new TonePlayer();
  const [playing, setPlaying] = useState<Record<string, number>>({});
  const [volume, setVolume] = useState(0.5);

  useEffect(() => {
    player.current!.volume = volume;
  }, [volume]);
  useEffect(() => () => player.current?.play({}), []);

  return useMemo(() => {
    const set = (tones: Record<string, number>) => {
      player.current!.play(tones); // Called straight from the tap, as browsers require.
      setPlaying(tones);
    };
    const toggle = (id: string, hz: number) =>
      set(id in playing && Object.keys(playing).length === 1 ? {} : { [id]: hz });
    return { playing, set, toggle, volume, setVolume };
  }, [playing, volume]);
}
