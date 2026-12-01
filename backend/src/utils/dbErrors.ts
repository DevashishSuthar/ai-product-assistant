type PgErrorLike = { code?: string; constraint?: string; cause?: unknown };

/** Drizzle wraps the driver error, so the Postgres error (with `code`) may sit on `.cause`. */
const findPgError = (err: unknown): PgErrorLike | undefined => {
  let current: unknown = err;
  for (let depth = 0; depth < 3 && current && typeof current === "object"; depth++) {
    const candidate = current as PgErrorLike;
    if (typeof candidate.code === "string") return candidate;
    current = candidate.cause;
  }
  return undefined;
};

/** 23505 = unique_violation. Pass the constraint name to tell which unique column was hit. */
export const isUniqueViolation = (err: unknown, constraint?: string): boolean => {
  const pg = findPgError(err);
  return pg?.code === "23505" && (!constraint || pg.constraint === constraint);
};
