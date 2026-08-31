import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  // Expose the CARTO basemap key to the bundle. Only CARTO_* is added to the
  // default VITE_* prefix, so no other machine env leaks into the client.
  envPrefix: ["VITE_", "CARTO_"],
  build: {
    // The point datasets in public/data/ are large; raise the warning limit so
    // the build stays quiet about the (intentionally chunked) vendor bundles.
    chunkSizeWarningLimit: 1500,
  },
});
