import { type KeyboardEvent, useEffect, useRef, useState } from "react";
import { type PitchTrack, type Point, type Voice, semitones } from "../audio/track";
import { useText } from "../lib/text";

const HEIGHT = 168;
const TOP = 10;
const BOTTOM = HEIGHT - 24;
const LEFT = 40;
const TICKS = [60, 80, 100, 125, 150, 200, 250, 300, 400, 500, 600, 800, 1000, 1200, 1600, 2000];
/** Seconds shown while listening. */
const WINDOW = 15;
/** The scale never covers less than this many semitones, so a steady note looks steady. */
const LEAST = 14;

interface PitchChartProps {
  track: PitchTrack;
  voice: Voice | null;
  /** Length of the session so far. */
  seconds: number;
  /** Scrolls with the latest seconds. Otherwise shows the whole session, which can be read by touch or arrow keys. */
  live?: boolean;
}

export function PitchChart({ track, voice, seconds, live = false }: PitchChartProps) {
  const { t, num, duration, note } = useText();
  const box = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(0);
  const [chosen, setChosen] = useState<Point | null>(null);

  useEffect(() => {
    const observer = new ResizeObserver(() => setWidth(box.current!.clientWidth));
    observer.observe(box.current!);
    return () => observer.disconnect();
  }, []);

  const from = live ? seconds - WINDOW : 0;
  const to = Math.max(seconds, 1);
  const x = (time: number) => LEFT + ((time - from) / (to - from)) * (width - LEFT);

  let [low, high] = track.extent() ?? [110, 220];
  const missing = Math.max(4, LEAST - semitones(low, high)) / 2;
  low /= 2 ** (missing / 12);
  high *= 2 ** (missing / 12);
  const y = (hz: number) => BOTTOM - (semitones(low, hz) / semitones(low, high)) * (BOTTOM - TOP);

  const ticks = TICKS.filter((hz) => hz > low && hz < high).reduceRight<number[]>(
    (kept, hz) => (kept.length && y(hz) - y(kept.at(-1)!) < 26 ? kept : [...kept, hz]),
    [],
  );
  const lines = width ? track.lines(from, to, Math.min(width / 2, 400)) : [];
  const path = lines
    .map((line) => `M${line.map(({ time, hz }) => `${x(time).toFixed(1)} ${y(hz).toFixed(1)}`).join("L")}${line.length === 1 ? "h0" : ""}`)
    .join("");

  const readable = lines.flat();
  const choose = (time: number) => {
    if (!readable.length) return;
    setChosen(readable.reduce((best, point) => (Math.abs(point.time - time) < Math.abs(best.time - time) ? point : best)));
  };
  const onKey = (event: KeyboardEvent) => {
    const step = { ArrowLeft: -1, ArrowRight: 1 }[event.key];
    if (!step || !readable.length) return;
    event.preventDefault();
    const at = readable.findIndex((point) => point.time === chosen?.time);
    setChosen(readable[at < 0 ? 0 : Math.min(readable.length - 1, Math.max(0, at + step))]!);
  };

  const reading = !live && {
    tabIndex: 0,
    onPointerMove: (e: { clientX: number }) => choose(from + ((e.clientX - box.current!.getBoundingClientRect().left - LEFT) / (width - LEFT)) * (to - from)),
    onPointerDown: (e: { clientX: number }) => choose(from + ((e.clientX - box.current!.getBoundingClientRect().left - LEFT) / (width - LEFT)) * (to - from)),
    onKeyDown: onKey,
  };

  return (
    <figure className="chart">
      {!live && (
        <figcaption aria-live="polite">
          {chosen ? (
            <>
              <strong>{num(chosen.hz)} Hz</strong> {note(chosen.hz)} · {duration(chosen.time)}
            </>
          ) : (
            t.curveHelp
          )}
        </figcaption>
      )}
      <div
        ref={box}
        role="img"
        aria-label={voice ? t.curveLabel(duration(seconds), num(voice.typical), num(voice.low), num(voice.high)) : t.curve}
        {...reading}
      >
        <svg width={width} height={HEIGHT} aria-hidden="true">
          <clipPath id="plot">
            <rect x={LEFT} y={0} width={Math.max(0, width - LEFT)} height={BOTTOM + 2} />
          </clipPath>
          {voice && <rect className="band" x={LEFT} width={Math.max(0, width - LEFT)} y={y(voice.high) - 1} height={y(voice.low) - y(voice.high) + 2} />}
          {ticks.map((hz) => (
            <g key={hz}>
              <line className="grid" x1={LEFT} x2={width} y1={y(hz)} y2={y(hz)} />
              <text x={LEFT - 8} y={y(hz) + 4} textAnchor="end">
                {hz}
              </text>
            </g>
          ))}
          {voice && <line className="typical" x1={LEFT} x2={width} y1={y(voice.typical)} y2={y(voice.typical)} />}
          <path className="curve" d={path} clipPath="url(#plot)" />
          {chosen && !live && (
            <>
              <line className="cursor" x1={x(chosen.time)} x2={x(chosen.time)} y1={0} y2={BOTTOM} />
              <circle className="dot" cx={x(chosen.time)} cy={y(chosen.hz)} r={5} />
            </>
          )}
          <text x={LEFT} y={HEIGHT - 5}>
            {live ? t.secondsAgo(WINDOW) : "0 s"}
          </text>
          <text x={width} y={HEIGHT - 5} textAnchor="end">
            {live ? t.now : duration(seconds)}
          </text>
        </svg>
      </div>
    </figure>
  );
}
