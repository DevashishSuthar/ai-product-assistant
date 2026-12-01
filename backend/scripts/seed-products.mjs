// Loads a products JSON file through the running API, so validation and background
// embedding behave exactly as they do for the admin form.
//
//   node scripts/seed-products.mjs ./streetwear_products.json
//   API_URL=http://localhost:3000 node scripts/seed-products.mjs ./file.json
//
// Safe to re-run: products whose name already exists are skipped.
import { readFileSync } from "node:fs";

const API = process.env.API_URL ?? "http://localhost:3000";
const file = process.argv[2];
if (!file) {
  console.error("Usage: node scripts/seed-products.mjs <products.json>");
  process.exit(1);
}

const items = JSON.parse(readFileSync(file, "utf8"));
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

const listRes = await fetch(`${API}/api/products`);
if (!listRes.ok) {
  console.error(`Could not reach ${API}/api/products (HTTP ${listRes.status}). Is the backend running?`);
  process.exit(1);
}
const existing = new Set((await listRes.json()).map((p) => p.name));

let created = 0, skipped = 0, failed = 0;
for (const item of items) {
  if (existing.has(item.name)) { skipped++; continue; }
  const res = await fetch(`${API}/api/products`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(item),
  });
  if (res.ok) {
    created++;
    console.log(`+ ${item.name}`);
  } else {
    failed++;
    const body = await res.json().catch(() => ({}));
    console.error(`! ${item.name}: ${body.error ?? `HTTP ${res.status}`}`);
  }
  await sleep(300); // each create queues an embedding in Ollama; don't flood it
}
console.log(`\nDone. created: ${created}, skipped (already exist): ${skipped}, failed: ${failed}`);
console.log("Embeddings index in the background; watch the AI Index tab until everything shows 'indexed'.");
if (failed) process.exit(1);
