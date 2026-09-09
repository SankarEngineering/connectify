# Environment variables

Canonical names used by Spring (`application*.yml`), Compose, Vite, and CI. Do not invent aliases in scripts.

Local secrets stay in gitignored files: `.env` (Compose/RustFS) and optional `src/main/resources/application-dev.yml`. `application.yml` now carries local defaults so `bootRun` can start without a gitignored profile.

## Profiles

`application.yml` sets `spring.profiles.active: ${SPRING_PROFILES_ACTIVE:dev}`.

| Profile | File | Typical use |
| --- | --- | --- |
| `dev` (default) | `application.yml` defaults; optional gitignored `application-dev.yml` | `./gradlew bootRun` on a laptop |
| `docker` | `application-docker.yml` | API in a container talking to Compose Postgres |
| `prod` | `application-prod.yml` | Packaged JAR; secrets from the environment |

**The Hibernate pool must use `connectify_app`.** Connecting as `postgres` bypasses FORCE RLS. Flyway should keep using `FLYWAY_USER=postgres` to apply migrations.

## Backend (Spring)

| Variable | Used by | Default / notes |
| --- | --- | --- |
| `SPRING_PROFILES_ACTIVE` | Boot | `dev` from `application.yml`; compose example uses `docker` |
| `SERVER_PORT` | all | Default **10000** in `application.yml`; `prod`/`docker` **8080** |
| `SERVER_SHUTDOWN` | `prod` | `graceful` |
| `SPRING_DATASOURCE_URL` | app + Flyway URL | Default `jdbc:postgresql://localhost:5432/connectify`. Docker: `jdbc:postgresql://postgres:5432/connectify` |
| `SPRING_DATASOURCE_USERNAME` | Hibernate pool | Default **`connectify_app`**. Do **not** set this to `postgres` in running apps |
| `SPRING_DATASOURCE_PASSWORD` | Hibernate pool | Default `connectify_app` (created in Flyway; **rotate** outside local/dev) |
| `FLYWAY_USER` | Flyway migrate | Default `postgres` (table owner) |
| `FLYWAY_PASSWORD` | Flyway migrate | Default `postgres` locally |
| `FRONTEND_URL` | CORS + OAuth success + logout + SockJS allowed origin | Local: `http://localhost:3000`. **Required** on `prod` |
| `CLIENT_ID` | GitHub OAuth | Placeholder on `dev`/`docker`; **required** on `prod` |
| `CLIENT_SECRET` | GitHub OAuth | Same |
| `EMAIL_PASSWORD` | `email.password` → JavaMail password | Empty locally |
| `MAIL_HOST` | `application.yml` | `localhost` (Mailpit) |
| `MAIL_PORT` | `application.yml` | `1025` |
| `MAIL_USERNAME` | `application.yml` | empty |
| `MAIL_SMTP_AUTH` | `application.yml` | `false` locally |
| `MAIL_STARTTLS` | `application.yml` | `false` locally |
| `EMAIL_ENABLED` | `app.email.enabled` | `false` locally — codes are logged, not sent |
| `EMAIL_FROM` | `app.email.from` | `noreply@connectify.local` |
| `APP_NAME` | Mail subjects | `Connectify` |
| `STORAGE_TYPE` | `storage.type` | `LOCAL` on docker |
| `FREEMARKER_CACHE` | `prod` only | boolean |
| `RUSTFS_ENDPOINT` | `application.yml` | `http://localhost:9000` |
| `RUSTFS_PUBLIC_ENDPOINT` | `application.yml` | `http://localhost:9000` |
| `RUSTFS_ACCESS_KEY` | App + `rustfs` container | Must match Compose |
| `RUSTFS_SECRET_KEY` | App + `rustfs` container | Must match Compose |
| `RUSTFS_BUCKET` | `application.yml` | `springboot` |

Compose Postgres superuser is **not** parameterized: DB `connectify`, user `postgres`, password `postgres`, port `5432`. That user is for Flyway/admin, not the app pool.

## Frontend (Vite)

Loaded from `frontend/connectify/apps/web` via `loadEnv` / `import.meta.env`. Only `VITE_*` is exposed to the browser bundle. Names: `VITE_API_URL`, `VITE_BACKEND_URL` (see `apps/web/.env.example`).

| Variable | Used by | Default |
| --- | --- | --- |
| `VITE_BACKEND_URL` | `apps/web/vite.config.ts` proxy target (dev only) | `http://localhost:10000` |
| `VITE_API_URL` | `apps/web/src/lib/api.ts` origin prefix (built bundle) | empty = same-origin `/api` |

Dev server listens on **port 3000** so it matches `frontend.url`. `/api`, `/oauth2`, `/login/oauth2`, and `/ws` are proxied to the API (cookie stays first-party). `VITE_API_URL` is unused in that setup.

Production `dist` (`bun run build` → `apps/web/dist`): leave `VITE_API_URL` empty when the JAR (or reverse proxy) serves the SPA same-origin. Set it to the API origin (no trailing slash) if the UI is hosted separately. Values are baked in at **build** time. Copying `dist` into the JAR is still **MVP target** (CI still points at deleted `src/ui/message`).

## CI (`.github/workflows/build.yml`)

Secrets expected: `FRONTEND_URL`, `CLIENT_ID`, `CLIENT_SECRET`, `SPRING_DATASOURCE_*`, `FLYWAY_USER`, `FLYWAY_PASSWORD`, `FREEMARKER_CACHE`, `EMAIL_FROM`, `EMAIL_ENABLED`.

**Contradiction:** that workflow still builds `src/ui/message` with npm. The SPA lives in `frontend/connectify` and builds with **bun**. Treat the workflow path as stale until it is updated.
