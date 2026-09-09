#!/usr/bin/env bash
# Interactive laptop: Compose + ./gradlew bootRun + Vite dev (matches docs/deployment.md).
set -euo pipefail

. "$(CDPATH= cd -- "$(dirname -- "$0")" && pwd)/lib.sh"

cd "$ROOT"

ensure_run_dir
load_env_file
warn_if_superuser_pool
require_docker
require_java
require_bun

if pid_alive "$RUN_DIR/watch.pid"; then
  die "watch-build-host.sh is running (pid $(cat "$RUN_DIR/watch.pid")). Stop it first: ./scripts/stop-local.sh"
fi

compose_up_postgres

stop_pidfile "$RUN_DIR/api.pid"
stop_pidfile "$RUN_DIR/web.pid"

API_LOG="$RUN_DIR/bootRun.log"
WEB_LOG="$RUN_DIR/vite.log"
: >"$API_LOG"
: >"$WEB_LOG"

cleanup() {
  log "Shutting down local processes…"
  stop_pidfile "$RUN_DIR/web.pid"
  stop_pidfile "$RUN_DIR/api.pid"
}
trap cleanup EXIT INT TERM

export SERVER_PORT
export FRONTEND_URL
export VITE_BACKEND_URL
export SPRING_PROFILES_ACTIVE="${SPRING_PROFILES_ACTIVE:-dev}"

log "Starting API: ./gradlew bootRun (port ${SERVER_PORT})"
(
  cd "$ROOT"
  # --no-daemon keeps the wrapper in the foreground process tree so stop is reliable.
  exec ./gradlew bootRun --no-daemon
) >>"$API_LOG" 2>&1 &
echo $! >"$RUN_DIR/api.pid"

log "Installing frontend deps if needed, then Vite dev…"
(
  cd "$FRONTEND_DIR"
  bun install
  exec bun run --filter=web dev
) >>"$WEB_LOG" 2>&1 &
echo $! >"$RUN_DIR/web.pid"

cat <<EOF

Local stack starting.
  API:     http://localhost:${SERVER_PORT}  (health /actuator/health)
  SPA:     ${FRONTEND_URL}
  Mailpit: http://localhost:8025
  Logs:    $API_LOG
           $WEB_LOG

Ctrl+C stops both. Or: ./scripts/stop-local.sh
EOF

wait
