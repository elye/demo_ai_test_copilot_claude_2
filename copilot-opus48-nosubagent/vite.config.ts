import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

// The UI lives in /ui and imports the shared game engine from /engine.
export default defineConfig({
  root: "ui",
  plugins: [react()],
  server: {
    port: 5173,
    // Allow importing the engine which lives outside the Vite root.
    fs: { allow: [".."] },
  },
  build: {
    outDir: "../dist",
    emptyOutDir: true,
  },
});
