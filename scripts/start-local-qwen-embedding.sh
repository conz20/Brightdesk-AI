#!/usr/bin/env bash
set -euo pipefail

if [[ "$(uname -s)" != "Darwin" || "$(uname -m)" != "arm64" ]]; then
  echo "The verified Qwen embedding bootstrap currently supports macOS Apple Silicon only." >&2
  exit 1
fi

CACHE_DIR="${BRIGHTDESK_QWEN_EMBEDDING_CACHE_DIR:-$HOME/.cache/brightdesk-qwen-embedding}"
WORK_DIR="$CACHE_DIR/downloads"
LLAMA_VERSION="b10343"
LLAMA_ARCHIVE="llama-b10343-bin-macos-arm64.tar.gz"
LLAMA_SHA256="7834cb85f67b9f878974e7dd904c78b4b64ba81facb2ad77726a480fbd676d26"
LLAMA_URL="https://github.com/ggml-org/llama.cpp/releases/download/b10343/$LLAMA_ARCHIVE"
MODEL_NAME="Qwen3-Embedding-0.6B-Q8_0.gguf"
MODEL_SHA256="06507c7b42688469c4e7298b0a1e16deff06caf291cf0a5b278c308249c3e439"
MODEL_URL="https://huggingface.co/Qwen/Qwen3-Embedding-0.6B-GGUF/resolve/370f27d7550e0def9b39c1f16d3fbaa13aa67728/$MODEL_NAME"
MODEL_ALIAS="brightdesk-qwen3-embedding-0.6b"
PORT="8081"

mkdir -p "$CACHE_DIR" "$WORK_DIR"

EXTRACT_DIR="$WORK_DIR/llama-$LLAMA_VERSION"
ARCHIVE_PATH="$WORK_DIR/$LLAMA_ARCHIVE"
MODEL_FILE="$CACHE_DIR/$MODEL_NAME"

if [[ -f "$CACHE_DIR/server.pid" ]]; then
  old_pid="$(cat "$CACHE_DIR/server.pid")"
  if [[ "$old_pid" =~ ^[0-9]+$ ]] && kill -0 "$old_pid" 2>/dev/null &&
    ps -p "$old_pid" -o args= | grep -q '[l]lama-server' &&
    curl --silent --fail "http://127.0.0.1:$PORT/health" >/dev/null; then
    echo "Brightdesk local Qwen embedding server is already running."
    exit 0
  fi
  if [[ "$old_pid" =~ ^[0-9]+$ ]] && kill -0 "$old_pid" 2>/dev/null &&
    ps -p "$old_pid" -o args= | grep -q '[l]lama-server'; then
    kill "$old_pid" 2>/dev/null || true
    for attempt in $(seq 1 10); do
      kill -0 "$old_pid" 2>/dev/null || break
      sleep 1
    done
  fi
  rm -f "$CACHE_DIR/server.pid"
fi

if [[ ! -d "$EXTRACT_DIR" ]] || ! find "$EXTRACT_DIR" -type f -name llama-server -print -quit | grep -q .; then
  if [[ -f "$ARCHIVE_PATH" ]] &&
    ! printf '%s  %s\n' "$LLAMA_SHA256" "$ARCHIVE_PATH" | shasum --algorithm 256 --check --status; then
    rm -f "$ARCHIVE_PATH"
  fi
  if [[ ! -f "$ARCHIVE_PATH" ]]; then
    curl --fail --location --retry 3 --retry-delay 2 "$LLAMA_URL" --output "$ARCHIVE_PATH"
  fi
  printf '%s  %s\n' "$LLAMA_SHA256" "$ARCHIVE_PATH" | shasum --algorithm 256 --check
  rm -rf "$EXTRACT_DIR"
  mkdir -p "$EXTRACT_DIR"
  tar -xzf "$ARCHIVE_PATH" -C "$EXTRACT_DIR"
fi

LLAMA_SERVER="$(find "$EXTRACT_DIR" -type f -name llama-server -print -quit)"
if [[ -z "$LLAMA_SERVER" || ! -x "$LLAMA_SERVER" ]]; then
  echo "The verified macOS llama.cpp archive did not contain an executable llama-server." >&2
  exit 1
fi

while IFS= read -r library_file; do
  library_dir="$(dirname "$library_file")"
  export DYLD_LIBRARY_PATH="$library_dir${DYLD_LIBRARY_PATH:+:$DYLD_LIBRARY_PATH}"
done < <(find "$EXTRACT_DIR" -type f -name '*.dylib' -print | sort -u)

if [[ -f "$MODEL_FILE" ]] &&
  ! printf '%s  %s\n' "$MODEL_SHA256" "$MODEL_FILE" | shasum --algorithm 256 --check --status; then
  rm -f "$MODEL_FILE"
fi
if [[ ! -f "$MODEL_FILE" ]]; then
  curl --fail --location --retry 3 --retry-delay 2 "$MODEL_URL" --output "$MODEL_FILE"
fi
printf '%s  %s\n' "$MODEL_SHA256" "$MODEL_FILE" | shasum --algorithm 256 --check

# CPU-only mode avoids the reported Apple Silicon Metal crash path for this model family.
"$LLAMA_SERVER" \
  --model "$MODEL_FILE" \
  --alias "$MODEL_ALIAS" \
  --embedding \
  --pooling last \
  --embd-normalize -1 \
  --host 127.0.0.1 \
  --port "$PORT" \
  --ctx-size 8192 \
  --threads 4 \
  --n-gpu-layers 0 \
  -np 1 \
  > "$CACHE_DIR/server.log" 2>&1 &
SERVER_PID="$!"
echo "$SERVER_PID" > "$CACHE_DIR/server.pid"

for attempt in $(seq 1 60); do
  if curl --silent --fail "http://127.0.0.1:$PORT/health" >/dev/null; then
    actual_alias="$(curl --silent --show-error --fail "http://127.0.0.1:$PORT/v1/models" | node -e 'let body="";process.stdin.setEncoding("utf8");process.stdin.on("data",chunk=>body+=chunk);process.stdin.on("end",()=>{const payload=JSON.parse(body);process.stdout.write(payload?.data?.[0]?.id ?? "");});')"
    if [[ "$actual_alias" == "$MODEL_ALIAS" ]]; then
      echo "Brightdesk local Qwen embedding server is ready on loopback port $PORT."
      exit 0
    fi
  fi
  if ! kill -0 "$SERVER_PID" 2>/dev/null; then
    echo "The local Qwen embedding server exited before becoming ready." >&2
    tail -n 80 "$CACHE_DIR/server.log" >&2 || true
    rm -f "$CACHE_DIR/server.pid"
    exit 1
  fi
  sleep 2
done

echo "The local Qwen embedding server did not become ready. Recent server output:" >&2
tail -n 80 "$CACHE_DIR/server.log" >&2 || true
exit 1
