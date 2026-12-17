#!/bin/bash
# Lens screenshots with the official simulator (VPS): scripts/sim-shots.sh <out-dir> <query> [inputs...]
# Example: scripts/sim-shots.sh store/raw/en "demo=paris&lang=en" down down
set -u
OUT=$1; QUERY=$2; shift 2
PORT=${SIM_PORT:-9911}
URL="http://127.0.0.1:${DEV_PORT:-5241}/?$QUERY"
SIM=~/tools/evenhub-sim/node_modules/@evenrealities/sim-linux-x64/bin/evenhub-simulator
mkdir -p "$OUT"
xvfb-run -a "$SIM" --automation-port "$PORT" "$URL" > "$OUT/sim.log" 2>&1 &
PID=$!
for i in $(seq 1 40); do curl -s -o /dev/null "http://127.0.0.1:$PORT/api/console" && break; sleep 0.5; done
sleep ${WAIT:-7}
n=1
curl -s "http://127.0.0.1:$PORT/api/screenshot/glasses" -o "$OUT/$n.png"
for a in "$@"; do
  curl -s -X POST -H 'content-type: application/json' -d "{\"action\":\"$a\"}" "http://127.0.0.1:$PORT/api/input" > /dev/null
  sleep ${STEP:-3}
  n=$((n+1))
  curl -s "http://127.0.0.1:$PORT/api/screenshot/glasses" -o "$OUT/$n.png"
done
curl -s "http://127.0.0.1:$PORT/api/console" > "$OUT/console.json"
pkill -f "automation-port $PORT" 2>/dev/null
sleep 2
kill $PID 2>/dev/null
wait 2>/dev/null
ls -la "$OUT"
