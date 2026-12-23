# AI Product Assistant

A lightweight full-stack product discovery assistant using AI-powered retrieval and a clean admin dashboard.

## Project structure

- `backend/` - Express API, Drizzle ORM, Postgres/pgvector, RAG search, tool-calling agent, product image pipeline
- `frontend/` - React + TypeScript + Vite + Tailwind CSS, chat UI, product browser, admin panels (products, policies, embeddings, chat logs, debug)
- `e2e/` - Playwright API and UI tests (see `e2e/docs/TEST_PLAN.md`)

## Prerequisites

- Node.js (LTS) and pnpm 11
- Postgres with the `pgvector` extension
- [Ollama](https://ollama.com) running locally with the `nomic-embed-text` model (`ollama pull nomic-embed-text`), used for 768-d embeddings
- A Groq API key (chat uses an OpenAI-compatible endpoint)

## Setup

### Backend

1. Copy `backend/.env.example` to `backend/.env`
2. Fill in values:
   - `PORT=3000`
   - `NODE_ENV=development`
   - `DATABASE_URL`
   - `GROQ_API_KEY`
   - `GROQ_BASE_URL`, `GROQ_MODEL`
   - `EMBEDDING_MODEL`, `OLLAMA_HOST`
   - `CORS_ORIGIN`
   - Images: `PUBLIC_BASE_URL` (public API origin used to build image URLs), `UPLOAD_DIR`, `MAX_IMAGE_MB`, `MAX_IMAGES_PER_PRODUCT`
   - Optional: `AGENT_MAX_ROUNDS`, `TRUST_PROXY`, `RATE_LIMIT_*` (see `backend/.env.example` and `backend/src/configs/env.ts`)
3. Install dependencies:
   ```bash
   cd backend
   pnpm install
   ```
4. Start the backend (migrations are applied automatically):
   ```bash
   pnpm dev
   ```
5. Optionally seed data: `pnpm seed:products`, `pnpm seed:policies`, and `pnpm seed:images <folder>` (files named `SKU.jpg`, `SKU__2.jpg`, ...)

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

- **Chat with RAG + agent**: `POST /api/ai/chat` embeds the question, retrieves products and store policies from pgvector, then runs an agent loop (`services/agent.ts`) that can call read-only tools (`search_products`, `check_stock`, `compare_products` in `backend/src/tools/`) before answering. Replies stream over SSE.
- **Reply auditing**: `utils/replyAudit.ts` checks answers against the catalog; `pnpm audit:logs` runs it over stored chat logs.
- **Admin dashboard**: product CRUD with multi-image upload, policies, embedding health/reindex, chat logs, retrieval debugger.
- **Product images**: see below.

## Product images

Uploads go through `POST /api/products/:id/images` (multipart field `image`): multer (memory, size-capped) -> sharp (validated by content, EXIF-rotated, metadata stripped, converted to WebP: 1200x1500 full + 400x500 thumbnail) -> `ImageStorage`. The database stores only an ordered list of image UUIDs per product (first = main); URLs are derived from `PUBLIC_BASE_URL` and served from `/uploads` with immutable caching.

The default storage driver writes to local disk (`UPLOAD_DIR`). That is fine for local development and single-server deploys with a persistent volume. On ephemeral-disk hosts (Render, Heroku, containers) files are lost on redeploy: implement another driver of the `ImageStorage` interface (S3 / Cloudflare R2 / Cloudinary) in `services/imageStorage.ts`. Nothing else needs to change.

## API endpoints

Products
- `GET /api/products`
- `GET /api/products/:id`
- `POST /api/products` - saves the product and indexes it in the background (`embeddingStatus`: `pending` -> `indexed` | `failed`)
- `PUT /api/products/:id` - resets the status to `pending` and re-indexes in the background
- `DELETE /api/products/:id`
- `POST /api/products/ai/generate-description` - body `{ productId, productName, category?, currentDescription? }`
- `POST /api/products/:id/images` - multipart upload (field `image`); returns the updated product (201)
- `PUT /api/products/:id/images/order` - body `{ order: string[] }` of image ids
- `DELETE /api/products/:id/images/:imageId`
- Image files: `GET /uploads/products/<id>.webp` and `<id>-thumb.webp`

AI
- `GET /api/ai/search?q=...&k=5` - semantic product search
- `POST /api/ai/chat` - body `{ query, history? }`, responds with server-sent events:
  - `event: sources` - JSON array of the retrieved products (sent first, so clients don't need a separate search call)
  - tool step events while the agent calls tools (shown as "running" then "done" / "error")
  - `event: token` - JSON string with the next piece of the answer
  - `event: done` / `event: error` - end of stream
- `POST /api/debug/retrieval` - body `{ query }`, returns ranked matches with similarity scores

Admin
- `GET /api/admin/stats` - indexed / pending / failed product counts and index health
- `GET /api/admin/embeddings` - per-product index status (with the failure reason, if any)
- `GET/POST /api/admin/policies`, `PUT/DELETE /api/admin/policies/:id`, `POST /api/admin/policies/:id/reindex` - store policies (also retrieved by chat)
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

Limits are per client IP and per minute: `/api` overall (default 300), `/api/ai/*` and `/api/debug/*` (default 20), description generation (default 10), and image uploads. Exceeding a limit returns `429` with `{ "error": ... }`. Behind a reverse proxy, set `TRUST_PROXY` (for example `1`) so the real client IP is used.

## Testing

```bash
cd backend && pnpm typecheck && pnpm test
cd frontend && pnpm lint && pnpm build
cd e2e && pnpm test        # Playwright, needs the app running (see e2e/docs/TEST_PLAN.md)
```

Run a single backend test: `pnpm vitest run tests/agent.test.ts`.

CI (`.github/workflows/ci.yml`) runs the backend and frontend checks (not e2e).

## Known limitations

- There is no authentication: admin, write and upload endpoints are open and only rate limited. Add auth before exposing the API publicly.
- Uploaded images live in `backend/uploads/` (currently committed for seed data).

## Recommended workflow

- Run backend first on port `3000`
- Run frontend after backend is ready
- Use the chat UI for product queries and the admin dashboard for monitoring embeddings and search diagnostics
