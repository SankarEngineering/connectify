#!/usr/bin/env bash
set -euo pipefail

. "$(CDPATH= cd -- "$(dirname -- "$0")" && pwd)/lib.sh"

cd "$ROOT"

require_git
ensure_env_file
load_env_file
warn_if_superuser_pool
compose_up_postgres

printf '\n'
print_tool_versions
printf '\n'
cat <<EOF
Setup complete. .env stays on this machine (gitignored).

Next:
  ./scripts/run-local.sh          # this laptop: Compose + bootRun + Vite dev
  ./scripts/watch-build-host.sh   # other laptop: fetch, rebuild JAR+dist, restart
  ./scripts/stop-local.sh         # stop PIDs under .run/

API health (after run): http://localhost:${SERVER_PORT}/actuator/health
SPA (dev):              ${FRONTEND_URL}
Mailpit UI:             http://localhost:8025

See docs/local-run.md
EOF
