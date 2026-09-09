# Shared helpers for Connectify local/watch scripts. Sourced, not executed.
# Callers must set `set -euo pipefail` and use bash.

SCRIPT_DIR=$(CDPATH= cd -- "$(dirname -- "$0")" && pwd)
ROOT=$(CDPATH= cd -- "$SCRIPT_DIR/.." && pwd)
RUN_DIR="$ROOT/.run"
FRONTEND_DIR="$ROOT/frontend/connectify"
WEB_DIR="$FRONTEND_DIR/apps/web"
DIST_DIR="$WEB_DIR/dist"
STATIC_DIR="$ROOT/src/main/resources/static"
ENV_EXAMPLE="$ROOT/.env.example"
ENV_FILE="$ROOT/.env"

log() {
  printf '%s %s\n' "$(date '+%Y-%m-%dT%H:%M:%S')" "$*"
}

die() {
  printf '%s\n' "$*" >&2
  exit 1
}

ensure_run_dir() {
  mkdir -p "$RUN_DIR"
}

repo_java_version() {
  sed -n 's/.*JavaLanguageVersion.of(\([0-9][0-9]*\)).*/\1/p' "$ROOT/build.gradle" | head -n 1
}

repo_bun_version() {
  sed -n 's/.*"packageManager": "bun@\([^"]*\)".*/\1/p' "$FRONTEND_DIR/package.json" | head -n 1
}

load_env_file() {
  if [ -f "$ENV_FILE" ]; then
    set -a
    # shellcheck disable=SC1090
    . "$ENV_FILE"
    set +a
  fi
  SERVER_PORT="${SERVER_PORT:-10000}"
  FRONTEND_URL="${FRONTEND_URL:-http://localhost:3000}"
  VITE_BACKEND_URL="${VITE_BACKEND_URL:-http://localhost:${SERVER_PORT}}"
  SPRING_DATASOURCE_USERNAME="${SPRING_DATASOURCE_USERNAME:-connectify_app}"
  SPRING_PROFILES_ACTIVE="${SPRING_PROFILES_ACTIVE:-dev}"
}

warn_if_superuser_pool() {
  if [ "${SPRING_DATASOURCE_USERNAME:-connectify_app}" = "postgres" ]; then
    printf '%s\n' "WARNING: SPRING_DATASOURCE_USERNAME=postgres bypasses FORCE RLS. Use connectify_app (see docs/env.md)." >&2
  fi
}

ensure_env_file() {
  if [ ! -f "$ENV_FILE" ]; then
    if [ ! -f "$ENV_EXAMPLE" ]; then
      die "Missing $ENV_EXAMPLE"
    fi
    cp "$ENV_EXAMPLE" "$ENV_FILE"
    printf '%s\n' "Created $ENV_FILE from .env.example (not committed)."
  else
    printf '%s\n' "Using existing $ENV_FILE (not overwritten)."
  fi
}

compose_dir() {
  printf '%s\n' "${COMPOSE_PROJECT_DIR:-$ROOT}"
}

compose() {
  (
    cd "$(compose_dir)"
    if [ -n "${COMPOSE_FILE:-}" ]; then
      if docker compose version >/dev/null 2>&1; then
        docker compose -f "$COMPOSE_FILE" "$@"
      elif command -v docker-compose >/dev/null 2>&1; then
        docker-compose -f "$COMPOSE_FILE" "$@"
      else
        die "Docker Compose is required (docker compose or docker-compose)."
      fi
    else
      if docker compose version >/dev/null 2>&1; then
        docker compose "$@"
      elif command -v docker-compose >/dev/null 2>&1; then
        docker-compose "$@"
      else
        die "Docker Compose is required (docker compose or docker-compose)."
      fi
    fi
  )
}

require_docker() {
  command -v docker >/dev/null 2>&1 || die "Docker is required."
}

require_java() {
  command -v java >/dev/null 2>&1 || die "JDK $(repo_java_version) is required (java not on PATH)."
}

require_bun() {
  command -v bun >/dev/null 2>&1 || die "bun $(repo_bun_version) is required (https://bun.sh)."
}

require_git() {
  command -v git >/dev/null 2>&1 || die "git is required."
}

compose_up_postgres() {
  require_docker
  log "Starting Docker Compose infrastructure (Postgres, Mailpit, RustFS)…"
  compose up -d
  wait_for_postgres
}

wait_for_postgres() {
  local i
  i=0
  while [ "$i" -lt 45 ]; do
    if compose exec -T postgres pg_isready -U postgres -d connectify >/dev/null 2>&1; then
      log "Postgres is ready."
      return 0
    fi
    i=$((i + 1))
    sleep 1
  done
  die "Postgres did not become ready. Check: docker compose -f $(compose_dir)/docker-compose.yml ps"
}

pid_alive() {
  local file="$1"
  local pid
  [ -f "$file" ] || return 1
  pid=$(cat "$file")
  [ -n "$pid" ] || return 1
  kill -0 "$pid" 2>/dev/null
}

kill_tree() {
  local pid="$1"
  local kids
  local k
  [ -n "$pid" ] || return 0
  kids=$(pgrep -P "$pid" 2>/dev/null || true)
  for k in $kids; do
    kill_tree "$k"
  done
  kill "$pid" 2>/dev/null || true
}

stop_pidfile() {
  local file="$1"
  local pid
  [ -f "$file" ] || return 0
  pid=$(cat "$file")
  if [ -n "$pid" ] && kill -0 "$pid" 2>/dev/null; then
    log "Stopping pid $pid ($file)"
    kill_tree "$pid"
    local n
    n=0
    while [ "$n" -lt 20 ] && kill -0 "$pid" 2>/dev/null; do
      n=$((n + 1))
      sleep 0.2 2>/dev/null || sleep 1
    done
    if kill -0 "$pid" 2>/dev/null; then
      kill -9 "$pid" 2>/dev/null || true
      kids=$(pgrep -P "$pid" 2>/dev/null || true)
      for k in $kids; do
        kill -9 "$k" 2>/dev/null || true
      done
    fi
  fi
  rm -f "$file"
}

find_boot_jar() {
  local jar
  jar=$(find "$ROOT/build/libs" -maxdepth 1 -name '*.jar' ! -name '*-plain.jar' ! -name '*-sources.jar' ! -name '*-javadoc.jar' 2>/dev/null | sort | tail -n 1 || true)
  if [ -z "$jar" ] || [ ! -f "$jar" ]; then
    return 1
  fi
  printf '%s\n' "$jar"
}

copy_dist_into_static() {
  if [ ! -d "$DIST_DIR" ]; then
    log "SPA dist missing at $DIST_DIR"
    return 1
  fi
  rm -rf "$STATIC_DIR"
  mkdir -p "$STATIC_DIR"
  cp -R "$DIST_DIR"/. "$STATIC_DIR"/
  log "Copied dist → src/main/resources/static/ (gitignored)"
}

spa_port_from_frontend_url() {
  local url="${FRONTEND_URL:-http://localhost:3000}"
  local port
  port=$(printf '%s' "$url" | sed -n 's#.*:\([0-9][0-9]*\).*#\1#p')
  if [ -z "$port" ]; then
    port=3000
  fi
  printf '%s\n' "$port"
}

print_tool_versions() {
  local req_java req_bun
  req_java=$(repo_java_version)
  req_bun=$(repo_bun_version)
  printf '%s\n' "This repo expects: JDK ${req_java:-17}, bun ${req_bun:-1.4.0}"
  if command -v java >/dev/null 2>&1; then
    printf '  java: '
    java -version 2>&1 | head -n 1
  else
    printf '%s\n' "  java: not found"
  fi
  if command -v bun >/dev/null 2>&1; then
    printf '  bun:  %s\n' "$(bun --version)"
  else
    printf '%s\n' "  bun:  not found"
  fi
  if command -v docker >/dev/null 2>&1; then
    printf '  docker: %s\n' "$(docker --version 2>/dev/null | head -n 1)"
  else
    printf '%s\n' "  docker: not found"
  fi
  if command -v git >/dev/null 2>&1; then
    printf '  git: %s\n' "$(git --version 2>/dev/null | head -n 1)"
  else
    printf '%s\n' "  git: not found"
  fi
}
