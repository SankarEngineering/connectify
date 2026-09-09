# Deployment

Ship shape for the MVP: **environment + frontend `dist` + backend JAR**. Compose is infrastructure only (Postgres, Mailpit, RustFS). It does not run the API or the SPA.

| Tool | This repo |
| --- | --- |
| Backend build | **Gradle** (`./gradlew`), not Maven. Project `core`, Java 17 |
| Frontend build | **Vite** in `frontend/connectify/apps/web` |
| JS package manager | **bun** (`packageManager: bun@1.4.0`), Turbo. Not npm/pnpm at the app root |
| Config | Spring profiles `dev` / `docker` / `prod`. Variable names in [env.md](./env.md) |

---

## Prerequisites

- JDK 17
- Docker (for Postgres at minimum)
- bun 1.4+ (frontend)

`application.yml` defaults: API port **10000**, `FRONTEND_URL=http://localhost:3000`, Hibernate user **`connectify_app` / `connectify_app`**, Flyway user **`postgres` / `postgres`**. Flyway creates `connectify_app` on first migrate. **Do not** point `SPRING_DATASOURCE_USERNAME` at `postgres` or FORCE RLS is a no-op.

Optional gitignored `application-dev.yml` can still override those defaults.

**Scripts:** after clone, [local-run.md](./local-run.md):

```bash
./scripts/setup-local.sh
./scripts/run-local.sh          # interactive laptop
./scripts/watch-build-host.sh   # other laptop: pull + rebuild + restart
```

---

## Local development

```mermaid
flowchart LR
  compose["docker compose up -d"] --> pg[Postgres :5432]
  compose --> mail[Mailpit :1025 / :8025]
  gradle["./gradlew bootRun"] --> api[API :10000]
  bun["bun run --filter=web dev"] --> vite[Vite :3000]
  vite -->|proxy /api /ws| api
  api --> pg
```

### 1. Infrastructure

From the repo root:

```bash
docker compose up -d
```

Optional: `cp .env.example .env` so RustFS keys match the app (Compose already has the same defaults).

### 2. API

```bash
./gradlew bootRun
```

Uses profile `dev`. Expected port **10000** (gitignored `application-dev.yml`). Flyway runs on startup.

Health: `http://localhost:10000/actuator/health`  
OpenAPI (dev): `http://localhost:10000/swagger-ui/index.html`

### 3. SPA

```bash
cd frontend/connectify
bun install
bun run --filter=web dev
```

Vite **3000**, proxies `/api` to `VITE_BACKEND_URL` (default `http://localhost:10000`). Open `http://localhost:3000` — auth, then workspace gate, then `/w/:id/c/:channelId`. `VITE_API_URL` is for production builds when the SPA is not same-origin (leave empty in dev). See [frontend.md](./frontend.md) and [env.md](./env.md).

Verification codes: with `app.email.enabled=false`, read the API log. With Mailpit enabled, UI is `http://localhost:8025`.

---

## Production-style package (MVP target)

CI (`.github/workflows/build.yml`) still builds `src/ui/message` with npm — that path is gone. Until CI is fixed, package locally:

### 1. Build the SPA

```bash
cd frontend/connectify
bun install --frozen-lockfile
bun run build
```

Output: `frontend/connectify/apps/web/dist/` (**Implemented**). Putting that `dist` into the JAR is the remaining gap.

If the UI will not be same-origin with `/api`, set `VITE_API_URL` before `bun run build`.

### 2. Copy `dist` into the JAR’s static directory

Spring Boot serves `classpath:/static/`. That directory is gitignored.

```bash
# from repo root
rm -rf src/main/resources/static
mkdir -p src/main/resources/static
cp -R frontend/connectify/apps/web/dist/. src/main/resources/static/
```

**MVP target:** add a resource handler so `/login` and `/signup` return `index.html` (Vite is a client router). Security already `permitAll`s `/`, `/index.html`, `/assets/**`.

### 3. Build the JAR

```bash
./gradlew clean bootJar
```

Artifact: `build/libs/core-0.0.1-SNAPSHOT.jar` (version from `build.gradle`). Skip tests: `./gradlew clean bootJar -x test`.

Optional container (expects the JAR already built):

```bash
docker build -t connectify-api .
```

`Dockerfile` copies `build/libs/*.jar`, exposes **8080**, health-checks `/actuator/health`.

### 4. Run with env + JAR

```bash
export SPRING_PROFILES_ACTIVE=prod
export SPRING_DATASOURCE_URL=jdbc:postgresql://HOST:5432/connectify
export SPRING_DATASOURCE_USERNAME=...
export SPRING_DATASOURCE_PASSWORD=...
export FRONTEND_URL=https://your-app.example
export CLIENT_ID=...          # GitHub OAuth; still required by application-prod.yml
export CLIENT_SECRET=...
export EMAIL_PASSWORD=...
export EMAIL_ENABLED=true
export EMAIL_FROM=noreply@example.com
export FREEMARKER_CACHE=true
export APP_NAME=Connectify
export STORAGE_TYPE=LOCAL     # or whatever the running storage adapter expects

java -jar build/libs/core-0.0.1-SNAPSHOT.jar
```

`application-prod.yml` also expects `storage.type` and `app.name`. Session cookie: `Secure=true`, `HttpOnly`, `SameSite=Lax` — serve HTTPS. Default port **8080** (`SERVER_PORT`). OpenAPI is disabled.

If the SPA is **not** in the JAR, `FRONTEND_URL` must be the SPA origin and CORS must allow it (`SecurityConfig` currently also hard-codes localhost and an ngrok host).

---

## Local vs prod

| | Local | Prod |
| --- | --- | --- |
| Profile | `dev` | `prod` |
| API port | 10000 (dev file) | 8080 |
| SPA | Vite 3000 + proxy | static files in JAR (**MVP target** pipeline) |
| DB | Compose Postgres, password `postgres` | Managed Postgres, secrets from env |
| Cookie `Secure` | false | true |
| Mail | Off or Mailpit | Real SMTP, `EMAIL_ENABLED=true` |
| OAuth | Placeholder client id | Real `CLIENT_ID` / `CLIENT_SECRET` |
| Swagger | on | off |
| RLS DB role | App: `connectify_app` (FORCE RLS). Flyway: `postgres`. **Open risk** if the pool is `postgres` | Same: never point `SPRING_DATASOURCE_USERNAME` at a superuser |

Do not point `prod` at Compose default credentials. Do not commit `application-dev.yml` or `.env`.

Release snapshots (branch, green `bootJar` + `bun run build`, annotated tags) are in [release.md](./release.md).
