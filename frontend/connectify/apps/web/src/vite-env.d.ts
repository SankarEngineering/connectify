/// <reference types="vite/client" />

interface ImportMetaEnv {
  /** Origin of the API in production builds. Empty = same-origin `/api`. */
  readonly VITE_API_URL?: string
  /** Vite dev-server proxy target. Defaults to http://localhost:10000. */
  readonly VITE_BACKEND_URL?: string
}

interface ImportMeta {
  readonly env: ImportMetaEnv
}
