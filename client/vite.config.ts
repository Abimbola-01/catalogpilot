import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";

// In development, requests to /api are forwarded to the Express server.
// This avoids CORS configuration and keeps the browser talking to one origin.
export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173,
    proxy: { "/api": "http://localhost:3001" },
  },
});
