import "@fontsource-variable/grenze-gotisch/index.css";
import "@fontsource-variable/instrument-sans/index.css";
import "./styles.css";
import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { App } from "./App";
import { enableOffline } from "./lib/offline";

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);

if (import.meta.env.PROD) addEventListener("load", () => void enableOffline());
