# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Layout

Three independent pnpm projects (no root workspace; run commands inside each folder):

- `backend/` – Express 5 + TypeScript (run with `tsx`, ESM), Drizzle ORM, Postgres + pgvector
- `frontend/` – React 19 + Vite + Tailwind 4, TanStack Router, react-hook-form + zod
- `e2e/` – Playwright suite (API + desktop/tablet/mobile UI). See `e2e/docs/TEST_PLAN.md` for setup; it uses `.env.e2e` and a DB guard.

## Commands

```bash
# backend (cd backend)
pnpm dev                      # tsx watch, port 3000; migrations auto-apply on startup
pnpm typecheck && pnpm test   # CI runs exactly these
pnpm vitest run tests/agent.test.ts            # single file
pnpm vitest run -t "test name"                 # single test by name
pnpm generate                 # drizzle-kit generate (new migration from model changes)
pnpm migrate                  # apply migrations manually
pnpm seed:products | seed:policies | seed:images <folder> | audit:logs

# frontend (cd frontend)
pnpm dev                      # vite, port 5173
pnpm lint && pnpm build       # CI runs exactly these (build = tsc -b && vite build)

# e2e (cd e2e)
pnpm test:api | pnpm test:ui | pnpm typecheck
```

Required backend env: `DATABASE_URL`, `GROQ_API_KEY` (validated at startup). Embeddings need a local Ollama running `nomic-embed-text` (768-d). See `backend/.env.example`; all tunables live in `backend/src/configs/env.ts`.

## Architecture

**Request flow:** `server.ts` → `routes/` → `controllers/` (HTTP only) → `services/` (logic/DB) → `models/` (Drizzle schema). `/uploads` is served statically, outside the `/api` router.

**Chat (RAG + agent)** – `POST /api/ai/chat` streams SSE. `services/ai.ts` (`streamRAGResponse`) embeds the query via Ollama, runs pgvector cosine search over products *and* policies, and decides whether it's a policy question (policy score must beat product score by `POLICY_LEAD_MARGIN`). It then hands off to `services/agent.ts` (`runAgentLoop`), an async generator that streams a model turn, runs requested tools, feeds results back, and repeats up to `AGENT_MAX_ROUNDS`; the final round runs with no tools so it always ends in an answer. Events: `sources`, `token`, tool steps, `done`/`error`. LLM is Groq via the OpenAI SDK (`configs/openai.ts`).

**Tools** (`backend/src/tools/`) – registry in `tools/index.ts`. Each tool exposes `parse` (arg validation) / `run`; `prepareToolCall` validates without running so the UI can announce the step first, and never throws (errors become messages the model reads). Tools must stay **read-only**: model input and catalog text are untrusted.

**Reply auditing** – `utils/replyAudit.ts` + `utils/mentions.ts` check the model's reply against catalog products; `scripts/audit-chat-logs.ts` runs this over stored chat logs.

**Embeddings** – saving a product returns immediately and indexes in the background (`embeddingStatus`: pending → indexed | failed). Admin reindex is guarded by a Postgres advisory lock (409 if running).

**Migrations** – schema in `src/models/`, SQL in `backend/drizzle/`, applied on startup. Never use `drizzle-kit push`; never edit an applied migration; commit the `.sql` and all of `drizzle/meta/`. Full procedure and troubleshooting in README.

**Product images** – DB stores only an ordered `images: string[]` of UUIDs (first = main) on `products`. Pipeline: `middleware/upload.ts` (multer, memory) → `services/imageProcessing.ts` (sharp: validates by content, EXIF-rotates, strips metadata, WebP full 1200×1500 + thumb 400×500) → `services/imageStorage.ts` (`ImageStorage` interface; local-disk driver writes `UPLOAD_DIR/products/<uuid>[-thumb].webp`). URLs are derived from `PUBLIC_BASE_URL`. Image endpoints are separate from `PUT /products/:id` so photo changes don't trigger re-embedding. To move to S3/R2, implement another `ImageStorage` driver and export it as `imageStorage`.

**Frontend** – `context/` holds the catalog state, `services/` the API client, `schemas/` the zod schemas, `types/` the shared types (`types/api.ts`). `index.css` is the only stylesheet.

## Gotchas

- There is no authentication: admin and write endpoints (`/api/admin`, product CRUD, image upload) are open. Rate limits (per IP) are the only guard; `TRUST_PROXY` must be set behind a proxy.
- `backend/uploads/` holds seeded product images and is currently tracked by git; in ephemeral-disk hosting it needs a persistent volume or a different storage driver.
- Similarity thresholds in `services/ai.ts` are tuned for `nomic-embed-text`; re-tune (Debug tab / `POST /api/debug/retrieval`) if the embedding model changes.
