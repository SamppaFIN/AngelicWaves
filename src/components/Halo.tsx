import { type ReactNode, type RefObject, useEffect, useRef } from "react";
import { MIN_HOLD } from "../audio/holds";
import { RAY_COUNT } from "../audio/listener";
import { TONES, haloTurn } from "../audio/tones";
import type { Player } from "../audio/usePlayer";
import type { Live } from "../audio/useListening";
import { useText } from "../lib/text";

/** Radii as a share of half the halo's width. */
const DISC = 0.58;
const TRACK = 0.635;
const RAYS = 0.685;
const LABELS = 0.92;
/** Seconds of holding that fill the ring once. */
const FULL_HOLD = 10;

/** Strength of the bead when it marks the last note instead of a sounding one. */
const FADED = 0.45;

const angleOf = (hz: number) => (haloTurn(hz) - 0.25) * 2 * Math.PI;

interface HaloProps {
  live: RefObject<Live>;
  rays: Float32Array;
  active: boolean;
  player: Player;
  children: ReactNode;
}

/** The dial. One turn is one octave, so a deep voice and a whistle land on the same ray. */
export function Halo({ live, rays, active, player, children }: HaloProps) {
  const { t } = useText();
  const canvas = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const element = canvas.current!;
    const context = element.getContext("2d")!;
    const smooth = new Float32Array(RAY_COUNT);
    const before = live.current.last;
    let bead = angleOf(before?.hz ?? 432);
    let beadShown = before ? FADED : 0;
    let frame = 0;
    let size = 0;
    let colours = readColours(element);

    const draw = () => {
      const { hz, match, last, held } = live.current;
      const shown = hz || last?.hz || 0;
      const half = size / 2;
      context.setTransform(1, 0, 0, 1, 0, 0);
      context.clearRect(0, 0, element.width, element.height);
      context.translate(element.width / 2, element.height / 2);
      const scale = element.width / size;
      context.scale(scale, scale);
      context.lineCap = "round";

      // Rays: the sound itself, folded onto one octave.
      for (let i = 0; i < RAY_COUNT; i++) {
        smooth[i]! += (rays[i]! ** 1.6 - smooth[i]!) * 0.35;
        const angle = (i / RAY_COUNT - 0.25) * 2 * Math.PI;
        const rest = i % 2 ? 0.02 : 0.045;
        ray(context, angle, half * RAYS, half * (RAYS + rest + smooth[i]! * 0.12), half * 0.011, colours.ray);
      }

      // The five tones.
      for (const tone of TONES) {
        const hit = match?.hit && match.tone === tone;
        ray(context, angleOf(tone), half * DISC, half * 0.785, half * (hit ? 0.045 : 0.022), hit ? colours.accent : colours.ink);
      }

      // The bead: the note being heard, or faintly the last one.
      beadShown += ((hz ? 1 : last ? FADED : 0) - beadShown) * 0.2;
      if (shown) {
        const turn = Math.PI * 2;
        const gap = (((angleOf(shown) - bead + Math.PI) % turn) + turn) % turn;
        bead += (gap - Math.PI) * 0.35;
      }
      if (beadShown > 0.01) {
        context.globalAlpha = beadShown;
        context.fillStyle = match?.hit ? colours.accent : colours.ink;
        context.beginPath();
        context.arc(Math.cos(bead) * half * TRACK, Math.sin(bead) * half * TRACK, half * 0.034, 0, 7);
        context.fill();
        context.globalAlpha = 1;
      }

      // Ring that fills while a tone is held.
      if (held > MIN_HOLD) {
        context.strokeStyle = colours.ring;
        context.lineWidth = half * 0.022;
        context.beginPath();
        context.arc(0, 0, half * (DISC - 0.03), -Math.PI / 2, -Math.PI / 2 + Math.min(1, held / FULL_HOLD) * Math.PI * 2);
        context.stroke();
      }
    };

    const loop = () => {
      draw();
      frame = requestAnimationFrame(loop);
    };
    const resize = new ResizeObserver(() => {
      size = element.clientWidth;
      element.width = element.height = Math.round(size * devicePixelRatio);
      draw();
    });
    resize.observe(element);
    const scheme = matchMedia("(prefers-color-scheme: dark)");
    const recolour = () => {
      colours = readColours(element);
      draw();
    };
    scheme.addEventListener("change", recolour);
    if (active) loop();
    return () => {
      cancelAnimationFrame(frame);
      resize.disconnect();
      scheme.removeEventListener("change", recolour);
    };
  }, [active, live, rays]);

  return (
    <div className="halo">
      <div className="disc" />
      <canvas ref={canvas} aria-hidden="true" />
      <div className="centre">{children}</div>
      {TONES.map((hz) => {
        const angle = angleOf(hz);
        const id = String(hz);
        const on = id in player.playing;
        return (
          <button
            key={hz}
            className="tone-label"
            aria-pressed={on}
            aria-label={t.playTone(hz, t.tones[hz]![0])}
            style={{ left: `${50 + Math.cos(angle) * LABELS * 50}%`, top: `${50 + Math.sin(angle) * LABELS * 50}%` }}
            onClick={() => player.toggle(id, hz)}
          >
            {hz}
          </button>
        );
      })}
    </div>
  );
}

function ray(context: CanvasRenderingContext2D, angle: number, from: number, to: number, width: number, colour: string) {
  const [x, y] = [Math.cos(angle), Math.sin(angle)];
  context.strokeStyle = colour;
  context.lineWidth = width;
  context.beginPath();
  context.moveTo(x * from, y * from);
  context.lineTo(x * to, y * to);
  context.stroke();
}

function readColours(element: Element) {
  const style = getComputedStyle(element);
  const read = (name: string) => style.getPropertyValue(name).trim();
  return { ink: read("--ink"), accent: read("--accent"), ring: read("--ring"), ray: read("--ray") };
}
