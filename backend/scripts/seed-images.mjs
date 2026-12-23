// Uploads product photos from a folder through the running API, so they get the same validation,
// resizing and storage as images added in the admin form.
//
//   node scripts/seed-images.mjs ./product-photos
//   API_URL=http://localhost:3000 node scripts/seed-images.mjs ./product-photos --force
//
// File names pick the product by SKU:
//   TEE-001.jpg        main image of TEE-001
//   TEE-001__2.jpg     second image    (TEE-001__3.png ... in numeric order)
// Products that already have images are skipped unless --force is given (then files are ADDED).
import { readdirSync, readFileSync } from "node:fs";
import { basename, extname, join } from "node:path";

const API = process.env.API_URL ?? "http://localhost:3000";
const dir = process.argv[2];
const force = process.argv.includes("--force");
if (!dir) {
  console.error("Usage: node scripts/seed-images.mjs <folder> [--force]");
  process.exit(1);
}

const TYPES = { ".jpg": "image/jpeg", ".jpeg": "image/jpeg", ".png": "image/png", ".webp": "image/webp", ".avif": "image/avif" };

// Group files by SKU, ordered by their number (no number = main image = 1)
const bySku = new Map();
for (const file of readdirSync(dir)) {
  const ext = extname(file).toLowerCase();
  if (!TYPES[ext]) continue;
  const m = basename(file, extname(file)).match(/^(.+?)(?:__(\d+))?$/);
  const sku = m[1].toLowerCase();
  const n = m[2] ? Number(m[2]) : 1;
  if (!bySku.has(sku)) bySku.set(sku, []);
  bySku.get(sku).push({ file, n });
}

const listRes = await fetch(`${API}/api/products`);
if (!listRes.ok) {
  console.error(`Could not reach ${API}/api/products (HTTP ${listRes.status}). Is the backend running?`);
  process.exit(1);
}
const products = await listRes.json();
const productBySku = new Map(products.map((p) => [String(p.sku).toLowerCase(), p]));

let uploaded = 0, skipped = 0, failed = 0;
for (const [sku, files] of bySku) {
  const product = productBySku.get(sku);
  if (!product) {
    console.error(`? no product with SKU "${sku}" (${files.length} file(s) ignored)`);
    failed += files.length;
    continue;
  }
  if (product.images?.length && !force) {
    console.log(`- ${product.sku}: already has ${product.images.length} image(s), skipped`);
    skipped += files.length;
    continue;
  }
  for (const { file } of files.sort((a, b) => a.n - b.n)) {
    const form = new FormData();
    form.append("image", new Blob([readFileSync(join(dir, file))], { type: TYPES[extname(file).toLowerCase()] }), file);
    const res = await fetch(`${API}/api/products/${product.id}/images`, { method: "POST", body: form });
    if (res.ok) {
      uploaded++;
      console.log(`+ ${product.sku} <- ${file}`);
    } else {
      failed++;
      const body = await res.json().catch(() => ({}));
      console.error(`! ${product.sku} <- ${file}: ${body.error ?? `HTTP ${res.status}`}`);
    }
  }
}
console.log(`\nDone. uploaded: ${uploaded}, skipped: ${skipped}, failed: ${failed}`);
if (failed) process.exit(1);
