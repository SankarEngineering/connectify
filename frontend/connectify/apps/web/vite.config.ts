import path from "path"
import tailwindcss from "@tailwindcss/vite"
import react from "@vitejs/plugin-react"
import { defineConfig, loadEnv } from "vite"

// https://vite.dev/config/
export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), "")
  // Spring Boot listens on 10000 by default (see src/main/resources/application-dev.yml).
  const backendUrl = env.VITE_BACKEND_URL ?? "http://localhost:10000"

  return {
    plugins: [react(), tailwindcss()],
    resolve: {
      alias: {
        "@": path.resolve(__dirname, "./src"),
      },
    },
    server: {
      // Matches frontend.url on the backend so OAuth redirects and CORS line up.
      port: 3000,
      proxy: {
        // Same-origin API calls keep the JSESSIONID cookie first-party.
        "/api": { target: backendUrl, changeOrigin: true },
        "/oauth2": { target: backendUrl, changeOrigin: true },
        "/login/oauth2": { target: backendUrl, changeOrigin: true },
        "/ws": { target: backendUrl, changeOrigin: true, ws: true },
      },
    },
  }
})
