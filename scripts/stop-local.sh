#!/usr/bin/env bash
# Stop processes recorded under .run/*.pid (API, SPA, watch loop).
set -euo pipefail

. "$(CDPATH= cd -- "$(dirname -- "$0")" && pwd)/lib.sh"

ensure_run_dir

# Watch first so its trap does not race a later restart.
stop_pidfile "$RUN_DIR/watch.pid"
stop_pidfile "$RUN_DIR/web.pid"
stop_pidfile "$RUN_DIR/api.pid"

log "Stopped local/watch PIDs under $RUN_DIR"
printf '%s\n' "Compose is still up (Postgres/Mailpit/RustFS). Stop it with: docker compose down"
