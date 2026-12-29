#!/bin/sh
# Stands in for the program it is linked as.
exec "$MARATUS_FAKE_RUNTIME" "$MARATUS_FAKE_MAIN" "$(basename "$0")" "$@"
