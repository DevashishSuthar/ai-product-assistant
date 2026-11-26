#!/bin/sh
# Starts the real backend against the isolated e2e DB and the local AI stub.
# Usage: startBackend.sh <port> <api-rate-limit-per-min>
set -e
cd "$(dirname "$0")/.."
./node_modules/.bin/tsx -e "import('./utils/dbGuard.ts').then(m=>m.assertE2eDatabase())"
export PORT="$1"
export NODE_ENV=test
export GROQ_API_KEY=stub-key
export GROQ_BASE_URL="http://localhost:$STUB_PORT/v1"
export GROQ_MODEL=stub-model
export OLLAMA_HOST="http://localhost:$STUB_PORT"
export CORS_ORIGIN="http://localhost:$FRONTEND_PORT"
export RATE_LIMIT_API_PER_MIN="$2"
export RATE_LIMIT_AI_PER_MIN="$2"
export RATE_LIMIT_GENERATE_PER_MIN="$2"
exec ./node_modules/.bin/tsx ../backend/src/server.ts
