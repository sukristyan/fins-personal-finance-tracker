#!/usr/bin/env bash
# Menjalankan image seketat di docker-compose.yml, lalu memastikan aplikasinya benar-benar dipakai:
# sehat, bisa daftar, dan datanya masih ada setelah container diganti.
# Pemakaian: smoke.sh <image> <versi> [platform]
set -euo pipefail
IMAGE=$1 VERSION=$2 PLATFORM=${3:-linux/amd64}
NAME=fins-smoke PORT=4010 URL=http://127.0.0.1:4010
cleanup() { docker rm -f "$NAME" >/dev/null 2>&1 || true; docker volume rm "$NAME" >/dev/null 2>&1 || true; }
trap 'code=$?; [ "$code" = 0 ] || docker logs "$NAME" 2>&1 | tail -50; cleanup; exit "$code"' EXIT
cleanup

start() {
  docker rm -f "$NAME" >/dev/null 2>&1 || true
  docker run -d --name "$NAME" --platform "$PLATFORM" --init --read-only --tmpfs /tmp --cap-drop ALL \
    --security-opt no-new-privileges:true --memory 512m -p "127.0.0.1:$PORT:3000" -v "$NAME:/app/data" "$IMAGE" >/dev/null
  for _ in $(seq 60); do
    if curl -fsS -m 5 "$URL/api/health" >/dev/null 2>&1; then return; fi
    sleep 1
  done
  echo "Aplikasi tidak menyala dalam 60 detik"; return 1
}
post() { curl -sS -m 20 -o /dev/null -w '%{http_code}' -H 'content-type: application/json' -d "$2" "$URL$1"; }
expect() { [ "$2" = "$3" ] || { echo "GAGAL $1: dapat $2, seharusnya $3"; exit 1; }; echo "ok    $1"; }

start
expect "bukan root" "$(docker exec "$NAME" id -u)" 1000
expect "arsitektur" "linux/$(docker exec "$NAME" node -p 'process.arch.replace("x64", "amd64")')" "$PLATFORM"
html=$(curl -fsS -m 20 "$URL/login")
case "$html" in *"version:\"$VERSION\""*) echo "ok    versi $VERSION" ;; *) echo "GAGAL versi di halaman bukan $VERSION"; exit 1 ;; esac
expect "daftar" "$(post /api/auth/register '{"name":"Smoke","email":"smoke@example.com","password":"rahasia123"}')" 200
start
expect "masuk setelah container diganti" "$(post /api/auth/login '{"email":"smoke@example.com","password":"rahasia123"}')" 200
expect "password salah ditolak" "$(post /api/auth/login '{"email":"smoke@example.com","password":"salah12345"}')" 401
