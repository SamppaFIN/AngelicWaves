import { useState } from "react";
import { type Session, shareUrl } from "../lib/session";

export function ShareButton({ session }: { session: Session }) {
  const [state, setState] = useState<"idle" | "copied" | "manual">("idle");
  const url = shareUrl(session);

  const share = async () => {
    try {
      // The share sheet suits phones; on a computer a copied link is quicker.
      if (navigator.share && matchMedia("(pointer: coarse)").matches) {
        await navigator.share({ title: "AngelicVoices session", url });
      } else {
        await navigator.clipboard.writeText(url);
        setState("copied");
        setTimeout(() => setState("idle"), 2500);
      }
    } catch (error) {
      if (!(error instanceof DOMException && error.name === "AbortError")) setState("manual");
    }
  };

  if (state === "manual") {
    return <input className="share-link" aria-label="Link to this session" readOnly value={url} onFocus={(e) => e.target.select()} autoFocus />;
  }
  return (
    <button onClick={share} aria-live="polite">
      {state === "copied" ? "Link copied" : "Share"}
    </button>
  );
}
