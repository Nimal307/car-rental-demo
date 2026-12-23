import { defineConfig, loadEnv } from "vite";
import react from "@vitejs/plugin-react";

// In development, calls to /api are forwarded to the FastAPI backend,
// so the React code never needs a hardcoded server URL.
export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, ".", "");
  const backendUrl = env.VITE_BACKEND_URL || "http://localhost:8000";

  return {
    plugins: [react()],
    server: {
      port: 5173,
      proxy: {
        "/api": { target: backendUrl, changeOrigin: true },
      },
    },
  };
});
