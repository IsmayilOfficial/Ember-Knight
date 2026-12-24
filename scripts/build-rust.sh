#!/usr/bin/env bash
set -euo pipefail

ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
CARGO_BIN="${CARGO:-cargo}"
if ! command -v "$CARGO_BIN" >/dev/null 2>&1; then
  if [ -x "$HOME/.cargo/bin/cargo" ]; then
    CARGO_BIN="$HOME/.cargo/bin/cargo"
  else
    echo "Error: cargo not found. Install Rust with the wasm32-unknown-unknown target." >&2
    exit 1
  fi
fi

"$CARGO_BIN" build \
  --target wasm32-unknown-unknown \
  --release \
  --manifest-path "$ROOT_DIR/rust/Cargo.toml"

mkdir -p "$ROOT_DIR/public"
cp "$ROOT_DIR/rust/target/wasm32-unknown-unknown/release/ember_knight_wasm.wasm" \
  "$ROOT_DIR/public/ember_engine.wasm"

echo "Built public/ember_engine.wasm"
