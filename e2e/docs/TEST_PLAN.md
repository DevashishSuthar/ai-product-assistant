# Test Plan – AI Product Assistant (Playwright E2E)

## 1. Application under test (derived from the code)
| Layer | Details |
|---|---|
| Backend | Express 5 + drizzle-orm + Postgres/pgvector. Routes: `/health`, `/api/products`, `/api/admin`, `/api/ai`, `/api/debug`, `/api/chat-logs`. 100 kb JSON limit, per-IP rate limits (api 300 / ai 20 / generate 10 per min). |
| AI | Embeddings via Ollama (`nomic-embed-text`, 768-d, async/background indexing with `pending → indexed/failed`). Chat via Groq (OpenAI-compatible), streamed to the browser as SSE (`sources`, `token`, `done`, `error`). |
| Frontend | Vite + React 19, no router. `Storefront` (catalog + chat) and `Back office` (Dashboard, Products, AI Index, Chat logs, System Health). |
| Auth | **None** (no login, tokens, roles). Treated as a documented gap, not implemented. |
| Not implemented | Pagination, sorting, text search (search is semantic only), import/export, session expiry, chat-history management UI. These are reported as N/A rather than tested. |

## 2. Test environment and isolation
* Dedicated Postgres database `product-sense-ai-e2e` (name must end with `-e2e`; `utils/dbGuard.ts` aborts otherwise). The dev DB is never touched.
* Test backend on `:3100` (+ a second instance on `:3101` with a 5 req/min limit for 429 tests), Vite on `:5174`, started by Playwright `webServer`.
* **No real AI providers.** `utils/stubServer.ts` (`:3199`) emulates Ollama embeddings (deterministic bag-of-words vectors) and Groq chat completions (streaming and non-streaming) with controllable modes: `ok`, `fail`, `slow`, `empty`, `midstream-error`. UI tests additionally use `page.route` for network faults.
* Every test starts from empty tables and a healthy stub (`cleanState` auto-fixture). Suite runs serially (shared DB + stub).
* Secrets: `.env.e2e` (git-ignored; `.env.e2e.example` committed). Test files contain no credentials or keys.

## 3. Structure
```
e2e/
  playwright.config.ts      projects: api, desktop (1440), tablet (820), mobile (390)
  fixtures/                 index.ts (api, stub, products factory, cleanState, page-error guard), pages.ts, admin.ts
  utils/                    env, dbGuard (guard + truncate), stubServer, startBackend.sh, sse parser, global setup/teardown
  tests/api/                products, ai (+debug, SSE), admin, chat logs, health
  tests/security/           hardening.api (rate limit, CORS, headers, missing-auth), access (UI auth gap)
  tests/user/               storefront, chat, responsive
  tests/admin/              products, dashboard, embeddings, chatlogs-debug
  docs/                     TEST_PLAN.md, TEST_REPORT.md
```

## 4. Coverage matrix
| Area | Scenarios |
|---|---|
| Storefront | load/nav, product fields & ₹ formatting, skeleton loading, empty state, API-failure state, category & price chips (strict `<`), "All", currency toggle (÷83), product dialog (Close/Esc/backdrop). |
| Chat | suggested prompts from catalog, streamed answer + markdown, sources + panel switching to "Recommended", no-match, history forwarding (welcome excluded), Enter/disabled send, 2000/2001 char limit, LLM/embedding failure, network abort, HTTP 500/429, SSE `error`, double-submit, empty LLM output, 30 s client timeout, XSS (assistant + user text), chat-log persistence + stable session id, Clear button. |
| Responsive | desktop split view vs tablet/mobile tabs, no horizontal overflow, admin reachable at every width, primary nav operable. |
| Admin – products | empty/list/price display, create (UI→DB→index→storefront→AI search), cancel/backdrop/focus, client + server validation, decimal price, 500 and network errors, double-click submit, very long text, duplicates, XSS, edit (prefill, reflect everywhere, re-index), edit of deleted item, delete (confirm/cancel/failure, removal from API/stats/search), touch-device row actions. |
| Admin – dashboard | zero state, stats vs API, failed embeddings → degraded, API/network failure, loading skeleton, recent queries & shortcuts, no console errors across tabs. |
| Admin – AI Index | list statuses/dimensions/error tooltip, re-index success/refresh, busy state (no double trigger), 409, 500/network, failures reported honestly, list API failure. |
| Admin – logs/health | empty, order, expand/collapse, truncation, XSS, errors, retrieval debug (validation, results, chips, no-match, provider failure, loading). |
| API | status codes & shapes for all routes; missing/invalid/whitespace/non-string fields; negative/decimal/array/boolean price; mass assignment; malformed JSON (400); >100 kb (413); invalid/unknown UUID (400/404); SQL-injection/HTML/unicode; duplicates; search `k` clamping/validation; SSE contract and failure modes; prompt grounding & prompt-injection placement; stats thresholds (down/degraded/healthy); reindex 200/409; chat-log CRUD/limits. |
| Security | rate limit 429, CORS allow-list, `X-Powered-By`, burst of invalid requests, **unauthenticated admin/mutating access (`test.fail`)**, expired token. |

## 5. Known-gap convention
Behaviour the product is *expected* to have but does not (authentication) is encoded with `test.fail(...)`. The suite stays green, and Playwright reports an "unexpected pass" as soon as auth is implemented, prompting removal of the annotation.

## 6. Running
```bash
cd e2e && pnpm install && npx playwright install chromium
cp .env.e2e.example .env.e2e      # fill in DATABASE_URL for a *-e2e database (pgvector enabled)
pnpm test                         # everything
npx playwright test --project=api # API only
pnpm report                       # open HTML report (traces + screenshots on failure)
```
