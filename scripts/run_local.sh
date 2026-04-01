#!/usr/bin/env bash
set -euo pipefail

ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
cd "$ROOT_DIR"

if [[ ! -f .env ]]; then
  cp .env.example .env
  echo "[Qdecision] created .env from .env.example"
fi

read_env_value() {
  local key="$1"
  local fallback="${2:-}"
  local value
  value="$(grep -E "^${key}=" .env | tail -n 1 | cut -d '=' -f2- || true)"

  if [[ -n "${value}" ]]; then
    echo "$value"
  else
    echo "$fallback"
  fi
}

if [[ ! -d node_modules ]]; then
  echo "[Qdecision] installing npm dependencies"
  npm install
fi

DEFAULT_PROVIDER="$(read_env_value DEFAULT_LLM_PROVIDER ollama)"
OLLAMA_FAST_MODEL="$(read_env_value OLLAMA_FAST_MODEL glm-4.7-flash:latest)"
OLLAMA_DEEP_MODEL="$(read_env_value OLLAMA_DEEP_MODEL qwen3.5:35b)"
OPENAI_API_KEY="$(read_env_value OPENAI_API_KEY)"

if [[ "$DEFAULT_PROVIDER" == "ollama" ]]; then
  if ! command -v ollama >/dev/null 2>&1; then
    echo "[Qdecision] ollama command not found. Install Ollama first."
    exit 1
  fi

  if ! ollama list >/dev/null 2>&1; then
    echo "[Qdecision] starting Ollama service"
    nohup ollama serve >/tmp/qdecision-ollama.log 2>&1 &
    sleep 3
  fi

  for model in "$OLLAMA_FAST_MODEL" "$OLLAMA_DEEP_MODEL"; do
    if ! ollama list | grep -q "$model"; then
      echo "[Qdecision] pulling model: $model"
      ollama pull "$model"
    fi
  done
else
  if [[ -z "$OPENAI_API_KEY" ]]; then
    echo "[Qdecision] DEFAULT_LLM_PROVIDER=openai but OPENAI_API_KEY is empty."
    exit 1
  fi
fi

if grep -q '^DATABASE_URL=file:' .env; then
  mkdir -p prisma
  touch prisma/dev.db
fi

mkdir -p logs/qdecision

echo "[Qdecision] preparing local SQLite database"
npm run db:generate
npm run db:push

echo "[Qdecision] starting dev server at http://127.0.0.1:3000"
exec npm run dev
