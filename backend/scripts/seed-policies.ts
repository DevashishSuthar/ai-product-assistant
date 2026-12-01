// Loads scripts/policies.json into the `policies` table and embeds each policy.
//
//   pnpm seed:policies                       (uses scripts/policies.json)
//   pnpm seed:policies ./other-file.json
//
// Needs Postgres + Ollama running, and these in .env (they replace the {{TOKENS}} in the JSON):
//   SUPPORT_EMAIL  SUPPORT_WHATSAPP  SUPPORT_HOURS
//   GRIEVANCE_OFFICER_NAME  GRIEVANCE_EMAIL  GRIEVANCE_PHONE
//
// Idempotent: policies are upserted by slug, so re-run it after editing the JSON or the .env values.
// Refuses to run while any placeholder is unresolved, so the chat never shows "[SUPPORT EMAIL]".
// Note: it overwrites title/summary/content/status of any slug in the file, including admin-tab edits.
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { db, pool } from '../src/configs/db';
import { policies } from '../src/models';
import { buildPolicyContent, generateQueryEmbedding } from '../src/services/embedding';
import { findBracketPlaceholders, resolvePlaceholders } from '../src/utils/policyTemplate';

type PolicyInput = {
  slug: string;
  type: string;
  title: string;
  summary: string;
  content: string;
  status?: 'active' | 'draft';
};

const file = resolve(process.argv[2] ?? 'scripts/streetwear_policies.json');
const raw: PolicyInput[] = JSON.parse(readFileSync(file, 'utf8'));

// 1. Validate shape and resolve placeholders BEFORE touching the DB or Ollama
const problems: string[] = [];
const missing = new Set<string>();
const seenSlugs = new Set<string>();

const prepared = raw.map((p) => {
  for (const field of ['slug', 'type', 'title', 'summary', 'content'] as const) {
    if (typeof p[field] !== 'string' || !p[field].trim()) problems.push(`${p.slug ?? '(no slug)'}: "${field}" is required`);
  }
  if (seenSlugs.has(p.slug)) problems.push(`${p.slug}: duplicate slug`);
  seenSlugs.add(p.slug);

  const resolved = {} as Record<'title' | 'summary' | 'content', string>;
  for (const field of ['title', 'summary', 'content'] as const) {
    const { text, missing: m } = resolvePlaceholders(p[field] ?? '', process.env);
    m.forEach((k) => missing.add(k));
    const leftovers = findBracketPlaceholders(text);
    if (leftovers.length) problems.push(`${p.slug}: unconverted placeholder ${leftovers.join(', ')} in "${field}"`);
    resolved[field] = text;
  }
  return { ...p, ...resolved, status: p.status ?? 'active' };
});

if (missing.size) {
  problems.push(`Missing .env values: ${[...missing].join(', ')}`);
}
if (problems.length) {
  console.error('Not seeding policies:\n' + problems.map((p) => `  - ${p}`).join('\n'));
  process.exit(1);
}

// 2. Embed + upsert
let ok = 0;
let failed = 0;
for (const p of prepared) {
  try {
    const embedding = await generateQueryEmbedding(buildPolicyContent(p));
    await db
      .insert(policies)
      .values({ ...p, embedding, embeddingStatus: 'indexed' as const, embeddingError: null })
      .onConflictDoUpdate({
        target: policies.slug,
        set: {
          type: p.type,
          title: p.title,
          summary: p.summary,
          content: p.content,
          status: p.status,
          embedding,
          embeddingStatus: 'indexed' as const,
          embeddingError: null,
          updatedAt: new Date(),
        },
      });
    ok++;
    console.log(`+ ${p.slug}`);
  } catch (err) {
    failed++;
    console.error(`! ${p.slug}: ${err instanceof Error ? err.message : err}`);
  }
}

console.log(`\nDone. upserted: ${ok}, failed: ${failed}`);
await pool.end();
if (failed) process.exit(1);