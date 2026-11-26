# Test Report – AI Product Assistant (Playwright E2E)

## 1. Summary
| Metric | Result |
|---|---|
| Total tests executed | **200** (final full run, 2 consecutive identical runs, ~1m41s) |
| Passed | **200** (191 normal passes + 9 *expected failures* for the missing-authentication gap, see §4) |
| Failed (unexpected) | **0** |
| Skipped | **0** |
| Flaky | **0** |
| Backend unit tests (vitest) | 12 / 12 passed (incl. new `validation.test.ts`) |

Breakdown by project: api 99 · desktop 96 · tablet 5 · mobile 5 (responsive spec runs on desktop, tablet and mobile).

**Overall status: PASS with known gaps** – all executed behaviour is verified; the app still has **no authentication/authorization** (by instruction not implemented) and the product-decision items in §4.

## 2. Bugs discovered and fixed
| ID | Severity | Finding | Root cause | Fix |
|---|---|---|---|---|
| BUG-01 | Medium | `POST /api/products` accepted `price: [1]` / `true` and stored `1` | `Number(body.price)` coerces arrays/booleans | `backend/src/utils/validation.ts`: only number/string inputs are coerced; unit test added |
| BUG-02 | Medium | `OLLAMA_HOST` (documented in `.env.example`) was ignored; embeddings always went to `127.0.0.1:11434` | ollama-js default client does not read the env var in Node | `configs/env.ts` + `services/embedding.ts` build `new Ollama({ host })` |
| BUG-03 | Low (security) | `X-Powered-By: Express` disclosed | Express default | `app.disable("x-powered-by")` in `server.ts` |
| BUG-04 | Medium | Admin Products/Chat-logs tables clipped on narrow screens; Edit/Delete only visible on mouse hover → unusable on touch | `overflow-hidden` wrapper; `opacity-0 group-hover` only | `overflow-x-auto`; actions also visible on `focus-within` and `hover: none` devices |
| BUG-05 | Medium | AI Index "Re-index" showed success even when every product failed | UI ignored `{indexed, failed}` response | `EmbeddingsTab.tsx` shows an error banner when `failed > 0` |
| BUG-06 | Low | Chat "Clear" button did nothing | no click handler | `useChat.clearChat` wired to `ChatHeader` |
| BUG-07 | Medium | Storefront showed "No products match this filter" when the products API failed | error swallowed (`silently fail`) | `ProductPanel.tsx` error state ("Couldn't load products") |

Each fix has a regression test that fails against the original behaviour (BUG-04 verified by temporarily reverting the fix).

## 3. Test-side issues found (not app bugs)
Strict-mode selector collisions (`All`/`Laptops`/`Search`/`Products`), rounding expectation for `indexedPercent`, `k=0` default semantics, and an assertion that matched `Re-indexed` via substring. All corrected in tests.

## 4. Remaining issues (not fixed)
| ID | Type | Description |
|---|---|---|
| GAP-AUTH | **Security / High** | No authentication or authorization: anyone can open the Back office UI, call `/api/admin/*`, create/edit/delete products, read/delete chat logs and trigger re-indexing. 9 `test.fail` tests document this (`tests/security/*`). Per instructions, auth was *not* implemented. |
| ISSUE-PRICE | Medium (product decision) | Same stored number is "cents" in admin (`4500` → `$45.00`) but whole rupees on the storefront (`₹4,500`); the INR/USD toggle then divides by 83. |
| ISSUE-ORDER | Low | `GET /api/products` has no `ORDER BY`; list order after reload is not deterministic. |
| ISSUE-FORM | Low | Admin form allows empty Category/Description client-side but the API requires them (error only after submit; fields not marked required). |
| ISSUE-COPY | Low | AI Index shows a hard-coded "0.03ms" latency and mentions BM25 keyword blending that does not exist. |
| ISSUE-DEAD | Info | `ProductCard.tsx` / `ProductModal.tsx` are unused; `/api/products/ai/generate-description` has no UI (API tested directly; it does not verify `productId` exists). |
| N/A | – | Pagination, sorting, product text search, import/export, session expiry and chat-history management are not implemented, so were not tested. |

## 5. Environment / external dependencies
* Real Groq and Ollama were **not** used (stubbed locally); real-provider behaviour (latency, model quality, quota) is therefore not covered. Failure handling of both providers is covered via stub modes.
* Only Chromium was exercised (desktop/tablet/mobile viewports). Firefox/WebKit not run.
* The existing dev database and backend on `:3000` were never used or modified.

## 6. Artifacts
All paths relative to `e2e/`:
* HTML report: `reports/html/index.html` (`pnpm report`)
* Machine-readable results: `reports/results.json`
* Screenshots / traces of failing tests: `reports/artifacts/<test-name>/test-failed-1.png`, `trace.zip` (`npx playwright show-trace <zip>`). The final runs had no unexpected failures, so no failure artifacts remain; earlier failures during development were triaged and resolved as described in §2–§3.

## 7. Files changed outside `e2e/`
`backend/src/utils/validation.ts`, `backend/src/configs/env.ts`, `backend/src/services/embedding.ts`, `backend/src/server.ts`, `backend/tests/validation.test.ts` (new), `frontend/src/components/admin/{ProductsTab,ChatLogsTab,EmbeddingsTab}.tsx`, `frontend/src/components/product/ProductPanel.tsx`, `frontend/src/components/chat/{ChatHeader,ChatInterface}.tsx`, `frontend/src/hooks/useChat.ts`.
