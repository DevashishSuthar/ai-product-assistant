import { asc, eq, sql } from "drizzle-orm";
import { db } from "../configs/db";
import logger from "../configs/logger";
import { policies } from "../models/index";
import type { NewPolicy } from "../models/Policy";
import type { PolicyInput } from "../utils/validation";
import { generatePolicyEmbedding } from "./embedding";

/**
 * What the admin UI gets for a policy. The 768-float vector itself is never selected, only
 * whether one exists. The chat retrieves a policy when it is status "active" AND has a vector
 * (see searchPolicies in services/ai.ts), so the UI derives "live in chat" from those two.
 */
const recordColumns = {
  id: policies.id,
  slug: policies.slug,
  type: policies.type,
  title: policies.title,
  summary: policies.summary,
  content: policies.content,
  status: policies.status,
  embeddingStatus: policies.embeddingStatus,
  embeddingError: policies.embeddingError,
  createdAt: policies.createdAt,
  updatedAt: policies.updatedAt,
  hasEmbedding: sql<boolean>`(${policies.embedding} IS NOT NULL)`,
  dimensions: sql<number | null>`vector_dims(${policies.embedding})`,
};

const toRecord = <T extends { hasEmbedding: boolean; dimensions: number | null }>(row: T) => ({
  ...row,
  hasEmbedding: Boolean(row.hasEmbedding),
  dimensions: row.dimensions ?? null,
});

export const listPolicies = async () => {
  const rows = await db
    .select(recordColumns)
    .from(policies)
    .orderBy(asc(policies.type), asc(policies.title));
  return rows.map(toRecord);
};

export const getPolicy = async (id: string) => {
  const [row] = await db.select(recordColumns).from(policies).where(eq(policies.id, id));
  return row ? toRecord(row) : null;
};

/**
 * Indexing never fails the request: the embedding is computed inline (one short call) so the
 * response already carries the final status, and a failure is recorded on the row ("failed" +
 * message) for the admin to see and retry.
 */
const indexQuietly = async (policy: { id: string; title: string; summary: string; content: string }) => {
  try {
    await generatePolicyEmbedding(policy);
  } catch (err) {
    logger.error(err, `Indexing failed for policy ${policy.id}`);
  }
};

export const createPolicy = async (data: PolicyInput) => {
  const [row] = await db.insert(policies).values(data as NewPolicy).returning({
    id: policies.id,
    title: policies.title,
    summary: policies.summary,
    content: policies.content,
  });
  await indexQuietly(row);
  return getPolicy(row.id);
};

/**
 * Re-embeds only when title, summary or content actually changed. Flipping a policy between
 * active and draft, or changing its type, leaves the vector and its status alone.
 * The slug is fixed after creation (the seed script upserts on it).
 */
export const updatePolicy = async (id: string, data: PolicyInput) => {
  const [current] = await db
    .select({ id: policies.id, title: policies.title, summary: policies.summary, content: policies.content })
    .from(policies)
    .where(eq(policies.id, id));
  if (!current) return null;

  const next = { ...current, ...data };
  const textChanged =
    next.title !== current.title || next.summary !== current.summary || next.content !== current.content;

  await db
    .update(policies)
    .set({
      ...data,
      ...(textChanged ? { embeddingStatus: "pending" as const, embeddingError: null } : {}),
      updatedAt: new Date(),
    })
    .where(eq(policies.id, id));

  if (textChanged) await indexQuietly({ id, title: next.title, summary: next.summary, content: next.content });
  return getPolicy(id);
};

export const deletePolicy = async (id: string) => {
  const [row] = await db.delete(policies).where(eq(policies.id, id)).returning({ id: policies.id, title: policies.title });
  return row ?? null;
};

/** Manual retry for one policy. Unlike create/update this throws, so the admin sees why it failed. */
export const reindexPolicy = async (id: string) => {
  const [row] = await db
    .select({ id: policies.id, title: policies.title, summary: policies.summary, content: policies.content })
    .from(policies)
    .where(eq(policies.id, id));
  if (!row) return null;
  await generatePolicyEmbedding(row);
  return getPolicy(id);
};
