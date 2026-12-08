#!/usr/bin/env bash
# Starts the consolidated backend and React frontend.
set -u
ROOT="$(cd "$(dirname "$0")" && pwd)"
PIDS=()
cleanup() { for p in "${PIDS[@]}"; do kill "$p" 2>/dev/null || true; done; }
trap cleanup EXIT INT TERM

command -v java >/dev/null 2>&1 || { echo "ERROR: Java 17+ is required."; exit 1; }
command -v node >/dev/null 2>&1 || { echo "ERROR: Node.js 18+ is required."; exit 1; }
command -v npm >/dev/null 2>&1 || { echo "ERROR: npm is required."; exit 1; }

( cd "$ROOT/backend" && bash ./mvnw spring-boot:run ) & PIDS+=($!)
cd "$ROOT/frontend"
[ -d node_modules ] || npm install || exit 1
(sleep 3; (xdg-open http://localhost:5173/ || open http://localhost:5173/) >/dev/null 2>&1) &
npm run dev
