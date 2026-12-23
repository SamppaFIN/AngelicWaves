import { useEffect, useMemo, useRef, useState } from "react";
import { type Sound, TonePlayer } from "./player";

export interface Player {
  /** What is sounding now: name → Hz. */
  playing: Record<string, number>;
  /** Starts the tone on its own, or stops it if it was already the one playing. */
  toggle(id: string, hz: number, sound?: Sound): void;
  set(tones: Record<string, number>, sound?: Sound): void;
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
  useEffect(() => {
    const current = player.current!;
    current.onEnd = (id) => setPlaying(({ [id]: _, ...rest }) => rest);
    return () => current.play({});
  }, []);

  return useMemo(() => {
    const set = (tones: Record<string, number>, sound?: Sound) => {
      player.current!.play(tones, sound); // Called straight from the tap, as browsers require.
      setPlaying(tones);
    };
    const toggle = (id: string, hz: number, sound?: Sound) =>
      set(id in playing && Object.keys(playing).length === 1 ? {} : { [id]: hz }, sound);
    return { playing, set, toggle, volume, setVolume };
  }, [playing, volume]);
}
