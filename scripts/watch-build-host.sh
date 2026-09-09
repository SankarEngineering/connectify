#!/usr/bin/env bash
# Build-host laptop: fetch a branch, rebuild JAR + SPA dist, restart the packaged stack.
set -euo pipefail

. "$(CDPATH= cd -- "$(dirname -- "$0")" && pwd)/lib.sh"

cd "$ROOT"

require_git
require_docker
require_java
require_bun

ensure_run_dir
ensure_env_file
load_env_file
warn_if_superuser_pool

ORIGIN="${ORIGIN:-origin}"
WATCH_INTERVAL="${WATCH_INTERVAL:-30}"
# Skip tests on the watch loop unless overridden (Testcontainers is slow for every pull).
GRADLE_BOOTJAR_ARGS="${GRADLE_BOOTJAR_ARGS:--x test}"
LOG="$RUN_DIR/watch.log"
DEPLOYED_SHA_FILE="$RUN_DIR/deployed.sha"
SPA_PORT="$(spa_port_from_frontend_url)"

if [ -z "${BRANCH:-}" ]; then
  if upstream=$(git rev-parse --abbrev-ref --symbolic-full-name '@{u}' 2>/dev/null); then
    BRANCH="${upstream#"$ORIGIN"/}"
  else
    BRANCH="mvp/org-collaboration"
  fi
fi

# Preview talks to the API on another port; bake that origin into dist.
export VITE_API_URL="${VITE_API_URL:-http://localhost:${SERVER_PORT}}"
export VITE_BACKEND_URL
export SERVER_PORT
export FRONTEND_URL
export SPRING_PROFILES_ACTIVE="${SPRING_PROFILES_ACTIVE:-dev}"

touch "$LOG"

log_tee() {
  log "$*" | tee -a "$LOG"
}

if pid_alive "$RUN_DIR/watch.pid"; then
  existing=$(cat "$RUN_DIR/watch.pid")
  if [ "$existing" != "$$" ]; then
    die "Already watching (pid $existing). Stop it with ./scripts/stop-local.sh"
  fi
fi
echo $$ >"$RUN_DIR/watch.pid"

cleanup() {
  log_tee "Watch exiting; stopping packaged stack."
  stop_pidfile "$RUN_DIR/web.pid"
  stop_pidfile "$RUN_DIR/api.pid"
  rm -f "$RUN_DIR/watch.pid"
}
trap cleanup EXIT INT TERM

checkout_branch() {
  git fetch --quiet "$ORIGIN" "$BRANCH"
  if git show-ref --verify --quiet "refs/heads/$BRANCH"; then
    git checkout -q "$BRANCH"
  else
    git checkout -q -B "$BRANCH" --track "$ORIGIN/$BRANCH"
  fi
}

current_sha() {
  git rev-parse HEAD
}

remote_sha() {
  git rev-parse "$ORIGIN/$BRANCH"
}

api_running() {
  pid_alive "$RUN_DIR/api.pid"
}

web_running() {
  pid_alive "$RUN_DIR/web.pid"
}

deployed_sha() {
  if [ -f "$DEPLOYED_SHA_FILE" ]; then
    cat "$DEPLOYED_SHA_FILE"
  fi
}

rebuild() {
  log_tee "Rebuild at $(current_sha)"
  if ! (
    cd "$FRONTEND_DIR"
    bun install --frozen-lockfile
    bun run build
  ) >>"$LOG" 2>&1; then
    log_tee "Frontend build failed (see $LOG)"
    return 1
  fi
  if ! copy_dist_into_static >>"$LOG" 2>&1; then
    log_tee "Copy dist into static/ failed"
    return 1
  fi
  # shellcheck disable=SC2086
  if ! ./gradlew bootJar $GRADLE_BOOTJAR_ARGS >>"$LOG" 2>&1; then
    log_tee "bootJar failed (see $LOG)"
    return 1
  fi
  if ! find_boot_jar >/dev/null; then
    log_tee "bootJar produced no JAR under build/libs"
    return 1
  fi
  current_sha >"$DEPLOYED_SHA_FILE"
  log_tee "Rebuild finished: $(find_boot_jar)"
}

restart_stack() {
  local jar
  jar=$(find_boot_jar) || {
    log_tee "No boot JAR; rebuild first."
    return 1
  }
  stop_pidfile "$RUN_DIR/web.pid"
  stop_pidfile "$RUN_DIR/api.pid"

  log_tee "Starting JAR $jar on port ${SERVER_PORT}"
  (
    cd "$ROOT"
    exec java -jar "$jar"
  ) >>"$LOG" 2>&1 &
  echo $! >"$RUN_DIR/api.pid"

  log_tee "Starting Vite preview for dist on port ${SPA_PORT} (FRONTEND_URL=${FRONTEND_URL})"
  (
    cd "$WEB_DIR"
    exec bun run preview -- --host 0.0.0.0 --port "$SPA_PORT"
  ) >>"$LOG" 2>&1 &
  echo $! >"$RUN_DIR/web.pid"
}

sync_and_maybe_rebuild() {
  if ! checkout_branch >>"$LOG" 2>&1; then
    log_tee "fetch/checkout of $ORIGIN/$BRANCH failed"
    return 1
  fi
  local local_sha remote
  local_sha=$(current_sha)
  remote=$(remote_sha)
  if [ "$local_sha" != "$remote" ]; then
    if git merge-base --is-ancestor "$local_sha" "$remote"; then
      log_tee "HEAD $local_sha is behind $ORIGIN/$BRANCH $remote; git pull --ff-only"
      if ! git pull --ff-only "$ORIGIN" "$BRANCH" >>"$LOG" 2>&1; then
        log_tee "ff-only pull failed (dirty tree or diverged history). Not rebasing, not forcing."
        return 1
      fi
    elif git merge-base --is-ancestor "$remote" "$local_sha"; then
      log_tee "Local HEAD is ahead of $ORIGIN/$BRANCH; not pulling."
    else
      log_tee "Local and $ORIGIN/$BRANCH have diverged. Not rebasing, not forcing."
      return 1
    fi
  fi
  local_sha=$(current_sha)
  local deployed
  deployed=$(deployed_sha)
  if [ "$local_sha" = "$deployed" ] && api_running && web_running; then
    log_tee "Already serving $local_sha; skip rebuild."
    return 0
  fi
  if [ "$local_sha" = "$deployed" ] && [ -n "$deployed" ]; then
    if find_boot_jar >/dev/null && [ -d "$DIST_DIR" ]; then
      log_tee "SHA unchanged but stack was down; restart only."
      restart_stack
      return 0
    fi
  fi
  rebuild && restart_stack
}

compose_up_postgres

log_tee "Watching $ORIGIN/$BRANCH every ${WATCH_INTERVAL}s. Log: $LOG"
log_tee "First sync/build (gradle/bun will download on a fresh clone)…"
sync_and_maybe_rebuild || log_tee "Initial sync failed; will retry."

cat <<EOF | tee -a "$LOG"

Build host stack (packaged, not bootRun):
  API JAR: ${VITE_API_URL:-http://localhost:${SERVER_PORT}}  (/actuator/health)
  SPA:     ${FRONTEND_URL}
  Branch:  $ORIGIN/$BRANCH
  Stop:    ./scripts/stop-local.sh

EOF

while true; do
  sleep "$WATCH_INTERVAL"
  if ! git fetch --quiet "$ORIGIN" "$BRANCH" >>"$LOG" 2>&1; then
    log_tee "git fetch failed; retry in ${WATCH_INTERVAL}s"
    continue
  fi
  sync_and_maybe_rebuild || log_tee "sync failed; retry in ${WATCH_INTERVAL}s"
done
