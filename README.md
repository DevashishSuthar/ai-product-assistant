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
2. Update `VITE_API_URL` if your backend is running on a different port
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

- `GET /api/products`
- `GET /api/products/:id`
- `POST /api/products`
- `PUT /api/products/:id`
- `DELETE /api/products/:id`
- `POST /api/admin/embeddings/reindex`
- `POST /api/ai/chat`
- `POST /api/ai/search`
- `GET /api/chat-logs`

## Notes

- `frontend/src/index.css` is the main stylesheet and includes all Tailwind CSS tokens, resets, and global styles.
- `frontend/src/App.css` is no longer part of the codebase.
- Dynamic prompt chips now reflect live product categories and brands rather than hardcoded examples.

## Recommended workflow

- Run backend first on port `3000`
- Run frontend after backend is ready
- Use the chat UI for product queries and the admin dashboard for monitoring embeddings and search diagnostics
