#!/usr/bin/env bash
# Compila y (re)arranca en segundo plano:
#   juego en http://localhost:4173/  ·  servidor de salas en ws://localhost:2599
# Los agentes lo llaman cada vez que cambian código.
set -uo pipefail
cd "$(git rev-parse --show-toplevel)"
LOGS=.agentes-tmp/logs
mkdir -p "$LOGS"

pkill -f "vite preview" 2>/dev/null || true
pkill -f "server/dist/index.js" 2>/dev/null || true
sleep 1

if ! npm run build >"$LOGS/build.log" 2>&1; then
  echo "FALLO al compilar el juego. Últimas líneas de $LOGS/build.log:"
  tail -40 "$LOGS/build.log"
  exit 1
fi

if ! npm run build --prefix server >"$LOGS/build-server.log" 2>&1; then
  echo "FALLO al compilar el servidor. Últimas líneas de $LOGS/build-server.log:"
  tail -40 "$LOGS/build-server.log"
  exit 1
fi

nohup npx vite preview --port 4173 --strictPort >"$LOGS/preview.log" 2>&1 &
PORT=2599 nohup node server/dist/index.js >"$LOGS/server.log" 2>&1 &

for _ in $(seq 1 30); do
  if curl -sf http://localhost:4173/ >/dev/null && curl -sf http://localhost:2599/salud >/dev/null; then
    echo "OK: juego en http://localhost:4173/ y servidor en ws://localhost:2599"
    exit 0
  fi
  sleep 1
done

echo "No arrancaron a tiempo. Logs:"
tail -20 "$LOGS/preview.log" "$LOGS/server.log"
exit 1
