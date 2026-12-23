import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";

export default defineConfig({
  // Relative URLs plus hash routing: the same build works on GitHub Pages
  // (/AngelicWaves/), on Heroku (/) and on any other static host.
  base: "./",
  plugins: [react()],
  worker: { format: "es" },
});
