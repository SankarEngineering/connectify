import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import path from 'path'

const backendUrl = process.env.VITE_API_BASE_URL || 'http://localhost:9090'

// https://vite.dev/config/
export default defineConfig({
  plugins: [
    react(),
    tailwindcss()
  ],
  resolve:{
    alias: {
      "@": path.resolve(__dirname, "./src"),
    },
  },
  define: {
    // Fix for sockjs-client which expects Node.js global
    global: 'globalThis',
  },
  server: {
    allowedHosts: ['connectify.com','bicolor-velva-singly.ngrok-free.dev'],
    proxy: {
      // Proxy API requests to the backend
      '/api': {
        target: backendUrl,
        changeOrigin: true,
        secure: false,
      },
      // Proxy OAuth2 login/redirect
      '/oauth2': {
        target: backendUrl,
        changeOrigin: true,
        secure: false,
      },
      '/login/oauth2': {
        target: backendUrl,
        changeOrigin: true,
        secure: false,
      },
      // Proxy logout
      '/logout': {
        target: backendUrl,
        changeOrigin: true,
        secure: false,
      },
      // Proxy WebSocket (SockJS uses HTTP initially, then upgrades)
      '/ws': {
        target: backendUrl,
        changeOrigin: true,
        secure: false,
        ws: true,
      },
    },
  }
})
