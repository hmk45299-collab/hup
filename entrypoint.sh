#!/bin/sh
# Chay PocketBase + cau noi Telegram (tg_bridge.py) trong cung mot container.
set -u

BRIDGE_PID=""
PB_PID=""

shutdown() {
  [ -n "$BRIDGE_PID" ] && kill "$BRIDGE_PID" 2>/dev/null
  [ -n "$PB_PID" ] && kill "$PB_PID" 2>/dev/null
  exit 0
}
trap shutdown TERM INT

/pb/pocketbase serve \
  --http=0.0.0.0:8080 \
  --dir=/pb/pb_data \
  --publicDir=/pb/pb_public \
  --hooksDir=/pb/pb_hooks \
  --migrationsDir=/pb/pb_migrations &
PB_PID=$!

# Chi bat cau noi khi da co du bien moi truong (TG_API_ID/TG_API_HASH + token webhook)
if [ -n "${TG_API_ID:-}" ] && [ -n "${TG_API_HASH:-}" ] && [ -n "${BANK_WEBHOOK_TOKEN:-}" ]; then
  (
    while true; do
      python3 /pb/tg_bridge.py
      rc=$?
      if [ "$rc" = "2" ]; then
        echo "[entrypoint] chua dang nhap Telegram -> cho 60s" >&2
        sleep 60
      else
        echo "[entrypoint] tg_bridge thoat (rc=$rc), khoi dong lai sau 10s..." >&2
        sleep 10
      fi
    done
  ) &
  BRIDGE_PID=$!
else
  echo "[entrypoint] chua du bien TG_* / BANK_WEBHOOK_TOKEN -> chua bat cau noi Telegram" >&2
fi

wait "$PB_PID"
