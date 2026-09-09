# Clone and run locally

Short path after `git clone`. Secrets stay in a local `.env` (gitignored). Do not commit it.

```bash
git clone <repo-url> connectify
cd connectify
./scripts/setup-local.sh
./scripts/run-local.sh          # interactive laptop
./scripts/watch-build-host.sh   # other laptop: pull + rebuild + restart
```

Stop PIDs under `.run/`: `./scripts/stop-local.sh`. Compose (Postgres / Mailpit / RustFS) stays up until `docker compose down`.

## Required tools

| Tool | This repo |
| --- | --- |
| git | clone / fetch |
| Docker | Compose for Postgres (Mailpit, RustFS) |
| JDK **17** | `build.gradle` toolchain |
| bun **1.4+** | `frontend/connectify` (`packageManager: bun@1.4.0`) |

`./scripts/setup-local.sh` copies `.env.example` → `.env` **only if `.env` is missing**, starts Compose, and prints detected versions.

The Hibernate pool must stay **`connectify_app`**, not `postgres` (FORCE RLS). See [env.md](./env.md).

## Interactive laptop — `run-local.sh`

Matches [deployment.md](./deployment.md) local development:

1. `docker compose up -d` (if Postgres is not ready)
2. `./gradlew bootRun --no-daemon` (API, default port **10000**)
3. `bun install` + `bun run --filter=web dev` in `frontend/connectify` (Vite **3000**)

Ctrl+C (or `stop-local.sh`) kills the child processes. Override with env: `SERVER_PORT`, `FRONTEND_URL`, `VITE_BACKEND_URL`, `COMPOSE_PROJECT_DIR`, `COMPOSE_FILE`.

## Build host laptop — `watch-build-host.sh`

Leave this running on a second machine that should stay current:

```bash
cd connectify
./scripts/setup-local.sh
./scripts/watch-build-host.sh
```

What it does:

- `git fetch` every **30s** (`WATCH_INTERVAL`)
- Tracks `ORIGIN` (default `origin`) and `BRANCH` (default `mvp/org-collaboration`, or the current upstream if `BRANCH` is unset)
- When `HEAD` is behind the remote: `git pull --ff-only` (no rebase, no force)
- Rebuilds: `bun run build` in `frontend/connectify`, copies `apps/web/dist` into `src/main/resources/static/` (gitignored, as in [deployment.md](./deployment.md)), then `./gradlew bootJar`
- Restarts a **packaged** stack: `java -jar` plus Vite **preview** of `dist` (not a second `bootRun`)
- PIDs and logs: `.run/` (`watch.log`, `api.pid`, `web.pid`, `deployed.sha`) — gitignored
- Skips rebuild if that SHA is already running

`/login` and `/signup` are not `permitAll` static routes on the API, so the build host still serves the SPA from preview on `FRONTEND_URL` (default `http://localhost:3000`) and the JAR on `SERVER_PORT` (default **10000**). Dist is baked with `VITE_API_URL` pointing at the JAR (override if needed).

| Variable | Default |
| --- | --- |
| `ORIGIN` | `origin` |
| `BRANCH` | `mvp/org-collaboration` or tracking branch |
| `WATCH_INTERVAL` | `30` |
| `GRADLE_BOOTJAR_ARGS` | `-x test` (set empty to run tests) |
| `SERVER_PORT` | `10000` |
| `FRONTEND_URL` | `http://localhost:3000` |

First run on a fresh clone is fine: Gradle and bun download their own deps.
