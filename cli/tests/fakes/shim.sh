#!/bin/sh
# Stands in for the program it is linked as.
MARATUS_FAKE_FROM=$(dirname "$0")
export MARATUS_FAKE_FROM
exec "$MARATUS_FAKE_RUNTIME" "$MARATUS_FAKE_MAIN" "$(basename "$0")" "$@"
