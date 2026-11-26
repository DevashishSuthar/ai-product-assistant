# AI Product Assistant

A lightweight full-stack product discovery assistant using AI-powered retrieval and a clean admin dashboard.

## Project structure

- `backend/` - Express API, Drizzle ORM, Postgres/pgvector, RAG search, AI streaming endpoint
- `frontend/` - React + TypeScript + Vite + Tailwind CSS, chat UI, product browser, admin panels

## Cleanup highlights

- Consolidated frontend types in `frontend/src/types/index.ts`
- Removed unused `frontend/src/App.css`; all app styling is now in `frontend/src/index.css`
- Pruned stale `frontend/src/data/mockData.ts` to only keep the admin stats placeholder used by `AdminDashboard`
- Fixed frontend API URL example in `frontend/.env.example` to match the backend default port `3000`
- Replaced hardcoded prompt examples with dynamic prompts based on actual product catalog data

## Setup

### Backend

1. Copy `backend/.env.example` to `backend/.env`
2. Fill in values:
   - `PORT=3000`
   - `NODE_ENV=development`
   - `DATABASE_URL`
   - `GROQ_API_KEY`
   - `GROQ_BASE_URL`
   - Optional: `TRUST_PROXY`, `RATE_LIMIT_API_PER_MIN`, `RATE_LIMIT_AI_PER_MIN`, `RATE_LIMIT_GENERATE_PER_MIN` (see `backend/.env.example`)
3. Install dependencies:
   ```bash
   cd backend
   pnpm install
   ```
4. Start the backend:
   ```bash
   pnpm dev
   ```

### Frontend

1. Copy `frontend/.env.example` to `frontend/.env`
2. Update `VITE_API_URL` if your backend is running on a different port; optionally set `VITE_INR_PER_USD` for the USD price toggle
3. Install dependencies:
   ```bash
   cd frontend
   pnpm install
   ```
4. Start the frontend:
   ```bash
   pnpm dev
   ```

## Key features

- `backend/src/controllers/ai.ts` provides `/api/ai/chat` SSE streaming for live AI responses
- `frontend/src/components/chat/ChatInterface.tsx` streams chat replies and keeps UX responsive
- `frontend/src/components/product/ProductPanel.tsx` loads products from the API instead of stale local mocks
- `frontend/src/components/admin/DebugTab.tsx` now suggests queries from the live catalog
- `frontend/src/types/index.ts` is the central type definition hub for shared UI models

## API endpoints

Products
- `GET /api/products`
- `GET /api/products/:id`
- `POST /api/products` - saves the product and indexes it in the background (`embeddingStatus`: `pending` -> `indexed` | `failed`)
- `PUT /api/products/:id` - resets the status to `pending` and re-indexes in the background
- `DELETE /api/products/:id`
- `POST /api/products/ai/generate-description` - body `{ productId, productName, category?, currentDescription? }`

AI
- `GET /api/ai/search?q=...&k=5` - semantic product search
- `POST /api/ai/chat` - body `{ query, history? }`, responds with server-sent events:
  - `event: sources` - JSON array of the retrieved products (sent first, so clients don't need a separate search call)
  - `event: token` - JSON string with the next piece of the answer
  - `event: done` / `event: error` - end of stream
- `POST /api/debug/retrieval` - body `{ query }`, returns ranked matches with similarity scores

Admin
- `GET /api/admin/stats` - indexed / pending / failed product counts and index health
- `GET /api/admin/embeddings` - per-product index status (with the failure reason, if any)
- `POST /api/admin/embeddings/reindex` - re-embeds every product; returns 409 if a re-index is already running (an advisory lock, so this also holds across multiple API instances)

Chat logs
- `GET /api/chat-logs`, `GET /api/chat-logs/:id`, `POST /api/chat-logs`, `DELETE /api/chat-logs/:id`

## Database schema changes

Schema lives in `backend/src/models/`; migrations in `backend/drizzle/` are applied automatically on backend startup (`initializeDatabase`). Never use `drizzle-kit push` — it bypasses migration history and causes "table already exists" errors.

Add/remove/rename a column, or add/drop a table:

1. Edit the model in `backend/src/models/` (for a new table, also export it from `models/index.ts`).
2. `cd backend && pnpm generate` — creates a new `drizzle/000N_*.sql` plus snapshot and journal entry.
3. Review the SQL. Add a backfill by hand if needed (e.g. `UPDATE ...`), and give new `NOT NULL` columns a default. Drizzle may prompt whether a column is a rename or a create+drop; answer carefully, as drops lose data.
4. `pnpm migrate` (or just restart the backend) to apply.
5. Update affected services/controllers/types, then `pnpm typecheck && pnpm test`.
6. Commit the model, the `.sql`, and everything in `drizzle/meta/`. Never edit or delete an already-applied migration; add a new one.

Troubleshooting:

- `table "x" already exists but is not recorded in drizzle.__drizzle_migrations`: the DB was created outside migrations. Either drop the DB and rerun, or baseline: insert the applied migration into the history, then migrate:
  ```bash
  shasum -a 256 backend/drizzle/0000_*.sql   # hash of the already-applied file
  psql "$DATABASE_URL" -c "insert into drizzle.__drizzle_migrations (hash, created_at) values ('<hash>', <\"when\" from drizzle/meta/_journal.json>)"
  cd backend && pnpm migrate
  ```
- `column "x" does not exist` at runtime: the migration hasn't been applied; run `pnpm migrate`.
- Dev-only full reset: `psql "$DATABASE_URL" -c "drop schema public cascade; drop schema drizzle cascade; create schema public"`, then restart the backend.

## Rate limiting

Limits are per client IP and per minute: `/api` overall (default 300), `/api/ai/*` and `/api/debug/*` (default 20), and description generation (default 10). Exceeding a limit returns `429` with `{ "error": ... }`. Behind a reverse proxy, set `TRUST_PROXY` (for example `1`) so the real client IP is used.

## Testing

```bash
cd backend && pnpm typecheck && pnpm test
cd frontend && pnpm lint && pnpm build
```

CI (`.github/workflows/ci.yml`) runs the same checks.

## Notes

- `frontend/src/index.css` is the main stylesheet and includes all Tailwind CSS tokens, resets, and global styles.
- `frontend/src/App.css` is no longer part of the codebase.
- Dynamic prompt chips now reflect live product categories and brands rather than hardcoded examples.

## Recommended workflow

- Run backend first on port `3000`
- Run frontend after backend is ready
- Use the chat UI for product queries and the admin dashboard for monitoring embeddings and search diagnostics
