import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";

// Served from GitHub Pages at /butlr/.
export default defineConfig({
  base: "/butlr/",
  plugins: [react()],
  server: { fs: { allow: [".."] } },
  // three.js arrives in its own lazily loaded chunk, after the page is interactive.
  build: { target: "es2022", chunkSizeWarningLimit: 1200 },
});
