#!/bin/sh
set -eu

DATA_DIR="/app/data"
if [ -n "${DB_PATH:-}" ] && [ "$DB_PATH" != ":memory:" ]; then
  DATA_DIR="$(dirname "$DB_PATH")"
elif [ -n "${RAILWAY_VOLUME_MOUNT_PATH:-}" ]; then
  DATA_DIR="$RAILWAY_VOLUME_MOUNT_PATH"
fi

if [ "$(id -u)" = "0" ]; then
  if [ -n "${RAILWAY_VOLUME_MOUNT_PATH:-}" ] && [ "$RAILWAY_VOLUME_MOUNT_PATH" != "/" ]; then
    mkdir -p "$RAILWAY_VOLUME_MOUNT_PATH"
    chown node:node "$RAILWAY_VOLUME_MOUNT_PATH"
  fi
  if [ -n "$DATA_DIR" ] && [ "$DATA_DIR" != "/" ] && [ "$DATA_DIR" != "." ]; then
    mkdir -p "$DATA_DIR"
    chown -R node:node "$DATA_DIR"
  fi
  exec setpriv --reuid="$(id -u node)" --regid="$(id -g node)" --init-groups -- "$@"
fi

exec "$@"
