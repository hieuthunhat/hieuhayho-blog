#!/usr/bin/env bash
# Isolated verification stack for hieublog: one API + one Vite client per worktree,
# on ports that never collide with the user's own `npm run dev` (4000 / 5174).
#
#   blog-verify.sh launch      start API (4480-4487) + client (5480-5487)
#   blog-verify.sh doctor      read-only health check of the recorded instance
#   blog-verify.sh evidence L  create and print an evidence dir for label L
#   blog-verify.sh admin-cookie  print an admin JWT valid ONLY for this instance
#   blog-verify.sh cleanup     stop only what launch started
#
# The Firestore emulator (:8080) is shared and NOT started or stopped here.
set -euo pipefail

ROOT=$(git rev-parse --show-toplevel)
STATE_DIR="$ROOT/.claude/verify-evidence"
STATE="$STATE_DIR/instance.json"
EMU_HOST=${FIRESTORE_EMULATOR_HOST:-localhost:8080}
mkdir -p "$STATE_DIR"

free_port() {
  local p
  for p in $(seq "$1" "$2"); do
    if ! lsof -nP -iTCP:"$p" -sTCP:LISTEN >/dev/null 2>&1; then echo "$p"; return 0; fi
  done
  return 1
}

json_get() { node -e "const s=require(process.argv[1]);console.log(s[process.argv[2]] ?? '')" "$STATE" "$1"; }

wait_http() { # url seconds
  local i
  for i in $(seq 1 "$2"); do
    curl -fsS -o /dev/null "$1" 2>/dev/null && return 0
    sleep 1
  done
  return 1
}

kill_tree() {
  local pid=$1 child
  for child in $(pgrep -P "$pid" 2>/dev/null); do kill_tree "$child"; done
  kill -TERM "$pid" 2>/dev/null || true
}

cmd_launch() {
  if [ -f "$STATE" ]; then
    echo "An instance is already recorded in $STATE. Run doctor to reuse it, or cleanup first." >&2
    exit 1
  fi
  if ! curl -fsS -o /dev/null "http://$EMU_HOST" 2>/dev/null; then
    echo "Firestore emulator not reachable at $EMU_HOST. Start it: npm run dev:emu" >&2
    exit 1
  fi
  [ -f "$ROOT/server/.env" ] || { echo "server/.env missing (copy server/.env.example)." >&2; exit 1; }

  local api_port client_port
  api_port=$(free_port 4480 4487) || { echo "No free API port in 4480-4487" >&2; exit 1; }
  client_port=$(free_port 5480 5487) || { echo "No free client port in 5480-5487" >&2; exit 1; }

  # A per-instance JWT secret: cookies minted for verification are useless
  # against the dev stack or production, whatever server/.env holds.
  local secret_file="$STATE_DIR/jwt.secret"
  (umask 077; openssl rand -hex 48 >"$secret_file")

  # dotenv and Vite both let existing process env win over .env files.
  (cd "$ROOT/server" && \
    JWT_SECRET="$(cat "$secret_file")" \
    PORT=$api_port CORS_ORIGIN="http://localhost:$client_port" COOKIE_SECURE=false \
    FIRESTORE_EMULATOR_HOST=$EMU_HOST GOOGLE_CLOUD_PROJECT=${VERIFY_PROJECT:-hieublog-local} \
    nohup npx tsx src/index.ts >"$STATE_DIR/api.log" 2>&1 &
    echo $! >"$STATE_DIR/api.pid")
  (cd "$ROOT/client" && \
    VITE_API_BASE="http://localhost:$api_port" \
    nohup npx vite --port "$client_port" --strictPort >"$STATE_DIR/client.log" 2>&1 &
    echo $! >"$STATE_DIR/client.pid")

  local api_pid client_pid
  api_pid=$(cat "$STATE_DIR/api.pid"); client_pid=$(cat "$STATE_DIR/client.pid")
  cat >"$STATE" <<EOF
{"apiPid":$api_pid,"clientPid":$client_pid,"apiPort":$api_port,"clientPort":$client_port,
 "api":"http://localhost:$api_port","base":"http://localhost:$client_port",
 "project":"${VERIFY_PROJECT:-hieublog-local}","startedAt":"$(date -u +%FT%TZ)"}
EOF
  rm -f "$STATE_DIR/api.pid" "$STATE_DIR/client.pid"

  wait_http "http://localhost:$api_port/api/health" 60 || { echo "API did not come up; see $STATE_DIR/api.log" >&2; exit 1; }
  wait_http "http://localhost:$client_port/" 60 || { echo "Client did not come up; see $STATE_DIR/client.log" >&2; exit 1; }
  echo "API    http://localhost:$api_port"
  echo "Client http://localhost:$client_port"
  echo "State  $STATE"
}

cmd_doctor() {
  [ -f "$STATE" ] || { echo "No instance recorded. Run launch." >&2; exit 1; }
  local ok=0 name pid port
  for name in api client; do
    pid=$(json_get "${name}Pid"); port=$(json_get "${name}Port")
    if kill -0 "$pid" 2>/dev/null; then echo "ok   $name pid $pid alive"; else echo "FAIL $name pid $pid dead"; ok=1; fi
    if lsof -nP -iTCP:"$port" -sTCP:LISTEN >/dev/null 2>&1; then echo "ok   $name port $port listening"; else echo "FAIL $name port $port not listening"; ok=1; fi
  done
  if curl -fsS "$(json_get api)/api/health" | grep -q '"ok":true'; then echo "ok   /api/health"; else echo "FAIL /api/health"; ok=1; fi
  if curl -fsS "$(json_get base)/" | grep -q 'id="root"'; then echo "ok   client shell"; else echo "FAIL client shell"; ok=1; fi
  if curl -fsS -o /dev/null "http://$EMU_HOST"; then echo "ok   emulator $EMU_HOST"; else echo "FAIL emulator $EMU_HOST"; ok=1; fi
  echo "logs $STATE_DIR/api.log ($(grep -ciE 'error' "$STATE_DIR/api.log" 2>/dev/null || true) error lines), $STATE_DIR/client.log"
  exit $ok
}

cmd_evidence() {
  local label=${1:-run} dir
  dir="$STATE_DIR/$(date +%Y%m%d-%H%M%S)-$label"
  mkdir -p "$dir"
  echo "$dir"
}

cmd_admin_cookie() {
  [ -f "$STATE" ] && [ -f "$STATE_DIR/jwt.secret" ] || { echo "No instance recorded. Run launch." >&2; exit 1; }
  (cd "$ROOT/server" && JWT_SECRET="$(cat "$STATE_DIR/jwt.secret")" \
    npx tsx -e "import('./src/lib/jwt.ts').then((m) => console.log(m.COOKIE_NAME + '=' + m.signAdminToken()))")
}

cmd_cleanup() {
  [ -f "$STATE" ] || { echo "Nothing recorded."; exit 0; }
  local pid
  for pid in "$(json_get apiPid)" "$(json_get clientPid)"; do
    [ -n "$pid" ] && kill_tree "$pid"
  done
  sleep 2
  for pid in "$(json_get apiPid)" "$(json_get clientPid)"; do
    [ -n "$pid" ] && kill -0 "$pid" 2>/dev/null && kill -KILL "$pid" 2>/dev/null || true
  done
  rm -f "$STATE" "$STATE_DIR/jwt.secret"
  echo "Stopped recorded instance. Evidence dirs kept in $STATE_DIR."
}

case "${1:-}" in
  launch) cmd_launch ;;
  doctor) cmd_doctor ;;
  evidence) shift; cmd_evidence "$@" ;;
  admin-cookie) cmd_admin_cookie ;;
  cleanup) cmd_cleanup ;;
  *) echo "usage: $0 launch|doctor|evidence <label>|admin-cookie|cleanup" >&2; exit 2 ;;
esac
